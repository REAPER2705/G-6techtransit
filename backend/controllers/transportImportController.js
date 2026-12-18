const crypto = require('crypto');
const { Readable } = require('stream');
const csvParser = require('csv-parser');
const XLSX = require('xlsx');
const Bus = require('../models/Bus');
const Route = require('../models/Route');
const Stop = require('../models/Stop');
const Trip = require('../models/Trip');
const StudentAssignment = require('../models/StudentAssignment');
const User = require('../models/User');
const { hashPassword } = require('./authController');
const { DEFAULT_SEG_SEC } = require('../config/constants');
const {
  emitToUsers,
  notifyRouteChange,
  notifyBusDriverAssigned,
  notifyAssignmentUpdated
} = require('../utils/socketEvents');

const DEFAULT_BUS_CAPACITY = 40;

const toOptionalNumber = (value) => {
  if (value === null || value === undefined) return null;
  const trimmed = String(value).trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
};

const formatArrivalTime = (value) => {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0 && value < 1) {
    const totalMinutes = Math.round(value * 24 * 60);
    const hh = Math.floor(totalMinutes / 60) % 24;
    const mm = totalMinutes % 60;
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }
  const str = String(value).trim();
  if (!str) return '';
  const asNum = Number(str);
  if (Number.isFinite(asNum) && asNum >= 0 && asNum < 1 && str.includes('.')) {
    const totalMinutes = Math.round(asNum * 24 * 60);
    const hh = Math.floor(totalMinutes / 60) % 24;
    const mm = totalMinutes % 60;
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }
  return str;
};

const parseBooleanFlag = (value, fallback = true) => {
  if (value === null || value === undefined || String(value).trim() === '') {
    return fallback;
  }
  const normalized = String(value).trim().toLowerCase();
  if (['true', '1', 'yes', 'active'].includes(normalized)) return true;
  if (['false', '0', 'no', 'inactive'].includes(normalized)) return false;
  return fallback;
};

const sanitizeBusCodeForUsername = (busCode) =>
  String(busCode || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

const buildBaseDriverUsername = (busCode, explicitUsername = '') => {
  const cleaned = String(explicitUsername || '').trim().toLowerCase();
  if (cleaned) return cleaned;
  const slug = sanitizeBusCodeForUsername(busCode);
  return slug ? `driver_${slug}` : 'driver_import';
};

const generateTemporaryPassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$';
  const bytes = crypto.randomBytes(10);
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
};

const normalizeHeaderKey = (header) =>
  String(header || '')
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');

const isExcelFile = (buffer, originalname = '') => {
  const lower = String(originalname || '').toLowerCase();
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) return true;
  return Buffer.isBuffer(buffer) && buffer.length >= 2 && buffer[0] === 0x50 && buffer[1] === 0x4b;
};

const parseExcelBuffer = (buffer) => {
  const wb = XLSX.read(buffer, { type: 'buffer' });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) return [];
  const rawRows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: '' });
  return rawRows.map((raw) => {
    const normalized = {};
    for (const [key, val] of Object.entries(raw)) {
      if (String(key).startsWith('__EMPTY')) continue;
      const normKey = normalizeHeaderKey(key);
      if (normKey) normalized[normKey] = val;
    }
    return normalized;
  });
};

const parseCsvBuffer = (buffer) =>
  new Promise((resolve, reject) => {
    const rows = [];
    Readable.from(buffer)
      .pipe(
        csvParser({
          mapHeaders: ({ header }) => normalizeHeaderKey(header)
        })
      )
      .on('data', (row) => rows.push(row))
      .on('end', () => resolve(rows))
      .on('error', reject);
  });

const parseSpreadsheetBuffer = async (buffer, originalname) => {
  if (isExcelFile(buffer, originalname)) {
    return parseExcelBuffer(buffer);
  }
  return parseCsvBuffer(buffer);
};

const parseStudentTokens = (raw) => {
  const val = String(raw.student ?? raw.students ?? raw.student_id ?? raw.roll_no ?? raw.roll_number ?? '').trim();
  if (!val) return [];
  return val
    .split(/[,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
};

const normalizeAndGroupRows = (rows) => {
  const busMap = new Map();
  const rowErrors = [];

  rows.forEach((raw, idx) => {
    const rowNum = idx + 2;
    const busCode = String(raw.bus_name || raw.bus_code || '').trim();
    const plate = String(raw.number_plate || raw.bus_registration_number || '').trim().toUpperCase();
    const numberPlateStatus = String(raw.number_plate_status || 'timetable_original').trim();
    const capacityRaw = toOptionalNumber(raw.capacity ?? raw.bus_capacity);
    const capacity = capacityRaw && capacityRaw >= 1 ? Math.round(capacityRaw) : DEFAULT_BUS_CAPACITY;
    const capacityStatus = String(raw.capacity_status || '').trim();
    const busStatus = String(raw.bus_status || 'active').trim().toLowerCase();

    const driverUsername = String(raw.driver_username || '').trim().toLowerCase();
    const driverTempPassword = String(raw.driver_temporary_password || '').trim();
    const driverName = String(raw.driver_full_name || raw.driver_name || '').trim();
    const driverPhone = String(raw.driver_phone || '').trim();
    const driverPhoneStatus = String(raw.driver_phone_status || '').trim();
    const driverEmail = String(raw.driver_email || '').trim().toLowerCase();

    const routeName = String(raw.route_name || '').trim() || (busCode ? `Route - ${busCode}` : '');
    const direction = String(raw.direction || '').trim() || 'to_college';
    const routeIsActive = parseBooleanFlag(raw.route_is_active, true);
    const totalDistanceKm = toOptionalNumber(raw.total_distance_km);
    const estimatedDurationMinutes = toOptionalNumber(raw.estimated_duration_minutes);

    const stopName = String(raw.stop_name || '').trim();
    const stopOrder = toOptionalNumber(raw.stop_order);
    const latitude = toOptionalNumber(raw.latitude);
    const longitude = toOptionalNumber(raw.longitude);
    const coordinateStatus = String(raw.coordinate_status || '').trim();
    const firstShiftArrival = formatArrivalTime(raw.first_shift_arrival);
    const firstShiftStatus = String(raw.first_shift_status || '').trim();
    const secondShiftArrival = formatArrivalTime(raw.second_shift_arrival);
    const secondShiftStatus = String(raw.second_shift_status || '').trim();
    const verificationNotes = String(raw.verification_notes || '').trim();
    const studentTokens = parseStudentTokens(raw);

    if (!busCode) {
      rowErrors.push(`Row ${rowNum}: Missing bus_name / bus_code`);
      return;
    }
    if (!stopName) {
      rowErrors.push(`Row ${rowNum} (${busCode}): Missing stop_name`);
      return;
    }

    const key = busCode.toUpperCase();
    if (!busMap.has(key)) {
      busMap.set(key, {
        busCode,
        numberPlate: plate,
        numberPlateStatus,
        capacity,
        capacityStatus,
        busIsActive: busStatus !== 'inactive',
        driverUsername,
        driverTempPassword,
        driverName,
        driverPhone,
        driverPhoneStatus,
        driverEmail,
        routeName,
        direction,
        routeIsActive,
        totalDistanceKm,
        estimatedDurationMinutes,
        stops: [],
        studentAssignments: []
      });
    }

    const group = busMap.get(key);
    if (!group.numberPlate && plate) group.numberPlate = plate;
    if (!group.driverName && driverName) group.driverName = driverName;
    if (!group.driverPhone && driverPhone) group.driverPhone = driverPhone;

    const seq = stopOrder !== null ? stopOrder : group.stops.length + 1;
    group.stops.push({
      name: stopName,
      sequence: seq,
      latitude,
      longitude,
      coordinateStatus,
      firstShiftArrival,
      firstShiftStatus,
      secondShiftArrival,
      secondShiftStatus,
      verificationNotes
    });

    for (const studentUsername of studentTokens) {
      group.studentAssignments.push({
        username: studentUsername,
        stopSequence: seq
      });
    }
  });

  for (const group of busMap.values()) {
    group.stops.sort((a, b) => a.sequence - b.sequence);
  }

  return { busGroups: Array.from(busMap.values()), rowErrors };
};

const analyzeTransportFile = async (buffer, originalname = '') => {
  const rows = await parseSpreadsheetBuffer(buffer, originalname);
  if (!rows.length) {
    const err = new Error('Uploaded file is empty or contains no data rows.');
    err.status = 400;
    throw err;
  }

  const headers = Object.keys(rows[0] || {});
  const hasBusCol = headers.includes('bus_name') || headers.includes('bus_code');
  const hasPlateCol = headers.includes('number_plate') || headers.includes('bus_registration_number');
  const hasDriverCol = headers.includes('driver_full_name') || headers.includes('driver_name');
  const hasStopCols = headers.includes('stop_name') && headers.includes('stop_order');

  const missingCols = [];
  if (!hasBusCol) missingCols.push('bus_name (or bus_code)');
  if (!hasPlateCol) missingCols.push('number_plate (or bus_registration_number)');
  if (!hasDriverCol) missingCols.push('driver_full_name (or driver_name)');
  if (!hasStopCols) missingCols.push('stop_name, stop_order');

  if (missingCols.length) {
    const err = new Error(`Missing required columns: ${missingCols.join(', ')}`);
    err.status = 400;
    throw err;
  }

  const { busGroups, rowErrors } = normalizeAndGroupRows(rows);

  const [existingBuses, existingDrivers, existingStudents] = await Promise.all([
    Bus.find().populate('driver', 'username name').populate('route', 'name'),
    User.find({ role: 'driver' }).select('username name phone assignedBusId'),
    User.find({ role: 'student' }).select('username')
  ]);

  const busByName = new Map(existingBuses.map((b) => [b.name.trim().toUpperCase(), b]));
  const busByPlate = new Map(existingBuses.map((b) => [b.numberPlate.trim().toUpperCase(), b]));
  const driverByUsername = new Map(existingDrivers.map((d) => [d.username.trim().toLowerCase(), d]));
  const studentUsernameSet = new Set(existingStudents.map((s) => s.username.trim().toLowerCase()));

  const plateToBusCodes = new Map();
  for (const g of busGroups) {
    if (!g.numberPlate) continue;
    if (!plateToBusCodes.has(g.numberPlate)) {
      plateToBusCodes.set(g.numberPlate, []);
    }
    plateToBusCodes.get(g.numberPlate).push(g.busCode);
  }

  const conflicts = [];
  const duplicatePlateBusOwners = new Map();
  for (const [plate, codes] of plateToBusCodes.entries()) {
    if (codes.length > 1) {
      duplicatePlateBusOwners.set(plate, codes[0]);
      conflicts.push({
        type: 'DUPLICATE_PLATE',
        numberPlate: plate,
        busCodes: codes,
        message: `Number plate ${plate} is duplicated across bus codes: ${codes.join(', ')}. Flagged for Admin verification.`
      });
    }
  }

  let missingPhones = 0;
  let syntheticPhones = 0;
  let syntheticPlates = 0;
  let missingCoordsStops = 0;
  let syntheticCoordsStops = 0;
  let syntheticShiftEstimates = 0;
  let verificationNotesCount = 0;
  let missingShiftTimingStops = 0;
  let newBusesCount = 0;
  let existingBusesCount = 0;
  let newDriversCount = 0;
  let existingDriversCount = 0;
  let totalStops = 0;

  const uniqueStudentsInFile = new Set();
  let newStudentsCount = 0;
  let existingStudentsCount = 0;

  const previewBuses = busGroups.map((g) => {
    totalStops += g.stops.length;
    if (!g.driverPhone) missingPhones += 1;
    if (g.driverPhoneStatus === 'synthetic_test_only') syntheticPhones += 1;
    if (g.numberPlateStatus === 'synthetic_temporary_pending_admin') syntheticPlates += 1;

    g.studentAssignments.forEach((sa) => {
      const key = sa.username.trim().toLowerCase();
      if (!uniqueStudentsInFile.has(key)) {
        uniqueStudentsInFile.add(key);
        if (studentUsernameSet.has(key)) existingStudentsCount += 1;
        else newStudentsCount += 1;
      }
    });

    let busVerificationNotes = 0;
    g.stops.forEach((s) => {
      if (s.latitude === null || s.longitude === null) missingCoordsStops += 1;
      if (s.coordinateStatus === 'synthetic_demo_not_for_navigation') syntheticCoordsStops += 1;
      if (s.firstShiftStatus === 'synthetic_estimate') syntheticShiftEstimates += 1;
      if (s.secondShiftStatus === 'synthetic_estimate') syntheticShiftEstimates += 1;
      if (s.verificationNotes) {
        verificationNotesCount += 1;
        busVerificationNotes += 1;
      }
      if (!s.firstShiftArrival && !s.secondShiftArrival) missingShiftTimingStops += 1;
    });

    const existingBus = busByName.get(g.busCode.toUpperCase());
    if (existingBus) existingBusesCount += 1;
    else newBusesCount += 1;

    const baseUsername = buildBaseDriverUsername(g.busCode, g.driverUsername);
    const existingDriver =
      (existingBus?.driver && existingDrivers.find((d) => d._id.toString() === existingBus.driver._id.toString())) ||
      driverByUsername.get(baseUsername);

    if (existingDriver) existingDriversCount += 1;
    else newDriversCount += 1;

    let status = 'ready';
    let conflictReason = null;

    if (!g.numberPlate) {
      status = 'conflict';
      conflictReason = 'Missing number_plate / bus_registration_number';
    } else if (!g.driverName) {
      status = 'conflict';
      conflictReason = 'Missing driver_full_name / driver_name';
    } else if (
      duplicatePlateBusOwners.has(g.numberPlate) &&
      duplicatePlateBusOwners.get(g.numberPlate) !== g.busCode &&
      !existingBus
    ) {
      status = 'conflict';
      conflictReason = `Duplicate number plate ${g.numberPlate} (already used by ${duplicatePlateBusOwners.get(g.numberPlate)}). Requires Admin verification.`;
    } else {
      const plateOwnerInDb = busByPlate.get(g.numberPlate);
      if (plateOwnerInDb && (!existingBus || plateOwnerInDb._id.toString() !== existingBus._id.toString())) {
        status = 'conflict';
        conflictReason = `Number plate ${g.numberPlate} already exists on bus "${plateOwnerInDb.name}". Requires Admin verification.`;
      }
    }

    const pendingAdminVerify = g.numberPlateStatus === 'synthetic_temporary_pending_admin';

    return {
      busCode: g.busCode,
      numberPlate: g.numberPlate,
      numberPlateStatus: g.numberPlateStatus,
      capacity: g.capacity,
      busStatus: existingBus ? 'existing' : 'new',
      driverName: g.driverName,
      driverUsername: existingDriver ? existingDriver.username : baseUsername,
      driverPhone: g.driverPhone,
      driverPhoneStatus: g.driverPhoneStatus,
      driverStatus: existingDriver ? 'existing' : 'new',
      routeName: g.routeName,
      direction: g.direction,
      routeIsActive: g.routeIsActive,
      stopCount: g.stops.length,
      studentCount: g.studentAssignments.length,
      stopsPreview: g.stops.slice(0, 5),
      verificationNotesCount: busVerificationNotes,
      pendingAdminVerify,
      status,
      conflictReason
    };
  });

  const warnings = [...rowErrors];
  if (syntheticPlates > 0) {
    const tempBuses = busGroups
      .filter((b) => b.numberPlateStatus === 'synthetic_temporary_pending_admin')
      .map((b) => `${b.busCode} (${b.numberPlate})`)
      .join(', ');
    warnings.push(`${syntheticPlates} bus(es) use a temporary synthetic number plate pending Admin verification: ${tempBuses}.`);
  }
  if (syntheticPhones > 0) {
    warnings.push(`${syntheticPhones} driver(s) have synthetic test phone numbers (synthetic_test_only).`);
  }
  if (missingPhones > 0) {
    warnings.push(`${missingPhones} driver(s) have no phone number in the file.`);
  }
  if (syntheticCoordsStops > 0) {
    warnings.push(`${syntheticCoordsStops} stop(s) have synthetic demo coordinates (synthetic_demo_not_for_navigation) — not verified real locations.`);
  }
  if (missingCoordsStops > 0) {
    warnings.push(`${missingCoordsStops} stop(s) have blank latitude/longitude and will be saved without map coordinates.`);
  }
  if (syntheticShiftEstimates > 0) {
    warnings.push(`${syntheticShiftEstimates} shift arrival time(s) are marked as synthetic_estimate.`);
  }
  if (verificationNotesCount > 0) {
    warnings.push(`${verificationNotesCount} stop row(s) include timetable verification notes (e.g. backwards/estimated times).`);
  }
  if (missingShiftTimingStops > 0) {
    warnings.push(`${missingShiftTimingStops} stop(s) have blank arrival times for both shifts.`);
  }

  return {
    rowsCount: rows.length,
    busGroups,
    conflicts,
    warnings,
    summary: {
      totalRows: rows.length,
      uniqueBuses: busGroups.length,
      uniqueDrivers: busGroups.length,
      uniqueRoutes: busGroups.length,
      totalStops,
      uniqueStudents: uniqueStudentsInFile.size,
      newStudents: newStudentsCount,
      existingStudents: existingStudentsCount,
      newBuses: newBusesCount,
      existingBuses: existingBusesCount,
      newDrivers: newDriversCount,
      existingDrivers: existingDriversCount,
      conflictCount: previewBuses.filter((b) => b.status === 'conflict').length,
      syntheticPlates,
      syntheticCoordsStops,
      verificationNotesCount
    },
    buses: previewBuses
  };
};

const previewTransportImport = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No CSV or Excel file uploaded.' });
    }
    const analysis = await analyzeTransportFile(req.file.buffer, req.file.originalname);
    return res.json({
      summary: analysis.summary,
      conflicts: analysis.conflicts,
      warnings: analysis.warnings,
      buses: analysis.buses
    });
  } catch (error) {
    console.error('previewTransportImport error:', error);
    return res.status(error.status || 500).json({
      message: error.message || 'Failed to preview transport file'
    });
  }
};

const escapeCsvCell = (val) => {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const buildCredentialsCsv = (credentials) => {
  const header = ['bus_name', 'driver_full_name', 'username', 'temporary_password', 'phone', 'first_login_password_change_required'];
  const lines = [header.join(',')];
  for (const cred of credentials) {
    lines.push(
      [
        cred.busCode,
        cred.fullName,
        cred.username,
        cred.temporaryPassword,
        cred.phone || '',
        'true'
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return lines.join('\n');
};

const findUniqueUsername = async (baseUsername) => {
  let candidate = baseUsername;
  let suffix = 2;
  // eslint-disable-next-line no-await-in-loop
  while (await User.exists({ username: candidate })) {
    candidate = `${baseUsername}_${suffix}`;
    suffix += 1;
  }
  return candidate;
};

const confirmTransportImport = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No CSV or Excel file uploaded.' });
    }

    const analysis = await analyzeTransportFile(req.file.buffer, req.file.originalname);

    const summary = {
      busesCreated: 0,
      busesUpdated: 0,
      busesSkipped: 0,
      driversCreated: 0,
      driversExisting: 0,
      routesCreated: 0,
      routesUpdated: 0,
      stopsCreated: 0,
      stopsUpdated: 0,
      studentsCreated: 0,
      studentsExisting: 0,
      assignmentsUpserted: 0,
      failedCount: 0,
      verificationCount: 0
    };

    const createdCredentials = [];
    const verificationRequired = [];
    const errors = [];
    const details = [];

    const previewByCode = new Map(analysis.buses.map((b) => [b.busCode.toUpperCase(), b]));

    for (const group of analysis.busGroups) {
      const previewItem = previewByCode.get(group.busCode.toUpperCase());

      if (previewItem?.status === 'conflict') {
        summary.busesSkipped += 1;
        summary.verificationCount += 1;
        verificationRequired.push({
          busCode: group.busCode,
          numberPlate: group.numberPlate,
          driverName: group.driverName,
          routeName: group.routeName,
          reason: previewItem.conflictReason
        });
        details.push({
          busCode: group.busCode,
          status: 'verification_required',
          reason: previewItem.conflictReason
        });
        continue;
      }

      if (group.numberPlateStatus === 'synthetic_temporary_pending_admin') {
        summary.verificationCount += 1;
        verificationRequired.push({
          busCode: group.busCode,
          numberPlate: group.numberPlate,
          driverName: group.driverName,
          routeName: group.routeName,
          reason: `Temporary synthetic number plate (${group.numberPlate}) pending Admin verification.`
        });
      }

      let createdDriverId = null;
      let createdRouteId = null;
      let createdStopIds = [];

      try {
        let existingBus = await Bus.findOne({
          name: { $regex: new RegExp(`^${group.busCode.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }
        });

        const baseUsername = buildBaseDriverUsername(group.busCode, group.driverUsername);
        let driver = null;

        if (existingBus?.driver) {
          driver = await User.findOne({ _id: existingBus.driver, role: 'driver' });
        }
        if (!driver) {
          driver = await User.findOne({ username: baseUsername, role: 'driver' });
        }

        if (driver) {
          let dirty = false;
          if (!driver.phone && group.driverPhone) {
            driver.phone = group.driverPhone;
            dirty = true;
          }
          if (!driver.phoneStatus && group.driverPhoneStatus) {
            driver.phoneStatus = group.driverPhoneStatus;
            dirty = true;
          }
          if (dirty) await driver.save();
          summary.driversExisting += 1;
        } else {
          const uniqueUsername = await findUniqueUsername(baseUsername);
          const tempPassword = group.driverTempPassword || generateTemporaryPassword();
          const hashedPassword = await hashPassword(tempPassword);

          driver = await User.create({
            username: uniqueUsername,
            password: hashedPassword,
            role: 'driver',
            name: group.driverName,
            phone: group.driverPhone || undefined,
            phoneStatus: group.driverPhoneStatus || '',
            firstLogin: true
          });
          createdDriverId = driver._id;
          summary.driversCreated += 1;

          createdCredentials.push({
            busCode: group.busCode,
            fullName: group.driverName,
            username: uniqueUsername,
            temporaryPassword: tempPassword,
            phone: group.driverPhone || ''
          });
        }

        const embeddedStops = group.stops.map((s, index) => ({
          name: s.name,
          lat: s.latitude,
          lng: s.longitude,
          seq: Number.isFinite(s.sequence) ? s.sequence : index + 1,
          coordinateStatus: s.coordinateStatus || '',
          firstShiftArrival: s.firstShiftArrival || '',
          firstShiftStatus: s.firstShiftStatus || '',
          secondShiftArrival: s.secondShiftArrival || '',
          secondShiftStatus: s.secondShiftStatus || '',
          verificationNotes: s.verificationNotes || ''
        }));

        const segStats = Array(Math.max(embeddedStops.length - 1, 0))
          .fill(null)
          .map(() => ({ avgSec: DEFAULT_SEG_SEC, samples: 1 }));

        let route = null;
        if (existingBus?.route) {
          route = await Route.findById(existingBus.route);
        }
        if (!route) {
          route = await Route.findOne({ name: group.routeName });
        }

        if (route) {
          route.name = group.routeName;
          route.direction = group.direction || 'to_college';
          route.isActive = group.routeIsActive;
          route.totalDistanceKm = group.totalDistanceKm;
          route.estimatedDurationMinutes = group.estimatedDurationMinutes;
          route.stops = embeddedStops;
          if (!route.segStats || route.segStats.length !== segStats.length) {
            route.segStats = segStats;
          }
          await route.save();
          summary.routesUpdated += 1;
        } else {
          route = await Route.create({
            name: group.routeName,
            direction: group.direction || 'to_college',
            isActive: group.routeIsActive,
            totalDistanceKm: group.totalDistanceKm,
            estimatedDurationMinutes: group.estimatedDurationMinutes,
            geojson: null,
            stops: embeddedStops,
            segStats
          });
          createdRouteId = route._id;
          summary.routesCreated += 1;
        }

        const existingStops = await Stop.find({ route: route._id }).sort({ sequence: 1 });
        const existingBySeq = new Map(existingStops.map((s) => [s.sequence, s]));
        const stopIdBySeq = new Map();

        for (const s of embeddedStops) {
          const existingStop = existingBySeq.get(s.seq);
          const stopPayload = {
            name: s.name,
            latitude: s.lat,
            longitude: s.lng,
            coordinateStatus: s.coordinateStatus,
            sequence: s.seq,
            route: route._id,
            firstShiftArrival: s.firstShiftArrival,
            firstShiftStatus: s.firstShiftStatus,
            secondShiftArrival: s.secondShiftArrival,
            secondShiftStatus: s.secondShiftStatus,
            verificationNotes: s.verificationNotes
          };

          if (existingStop) {
            await Stop.findByIdAndUpdate(existingStop._id, stopPayload, { runValidators: true });
            stopIdBySeq.set(s.seq, existingStop._id);
            summary.stopsUpdated += 1;
          } else {
            const newStop = await Stop.create(stopPayload);
            createdStopIds.push(newStop._id);
            stopIdBySeq.set(s.seq, newStop._id);
            summary.stopsCreated += 1;
          }
        }

        let bus = existingBus;
        if (bus) {
          bus.name = group.busCode;
          bus.numberPlate = group.numberPlate;
          bus.numberPlateStatus = group.numberPlateStatus || 'timetable_original';
          if (!bus.capacity) bus.capacity = group.capacity;
          bus.capacityStatus = group.capacityStatus || bus.capacityStatus || '';
          bus.driver = driver._id;
          bus.route = route._id;
          bus.isActive = group.busIsActive;
          await bus.save();
          summary.busesUpdated += 1;
        } else {
          bus = await Bus.create({
            name: group.busCode,
            numberPlate: group.numberPlate,
            numberPlateStatus: group.numberPlateStatus || 'timetable_original',
            capacity: group.capacity,
            capacityStatus: group.capacityStatus || '',
            driver: driver._id,
            route: route._id,
            isActive: group.busIsActive
          });
          summary.busesCreated += 1;
        }

        await Promise.all([
          Route.findByIdAndUpdate(route._id, { bus: bus._id }),
          User.findByIdAndUpdate(driver._id, {
            assignedBusId: bus._id,
            'driverMeta.bus': bus._id
          })
        ]);

        // Create & assign students listed on each stop row (if present in file)
        for (const sa of group.studentAssignments) {
          const stopId = stopIdBySeq.get(sa.stopSequence);
          if (!stopId) continue;

          const normalizedUsername = sa.username.trim();
          let student = await User.findOne({
            username: { $regex: new RegExp(`^${normalizedUsername.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
            role: 'student'
          });

          if (!student) {
            const hashedStudentPassword = await hashPassword(normalizedUsername);
            student = await User.create({
              username: normalizedUsername,
              password: hashedStudentPassword,
              role: 'student',
              name: normalizedUsername,
              firstLogin: true
            });
            summary.studentsCreated += 1;
          } else {
            summary.studentsExisting += 1;
          }

          await StudentAssignment.findOneAndUpdate(
            { student: student._id },
            { bus: bus._id, stop: stopId },
            { upsert: true, new: true, setDefaultsOnInsert: true }
          );
          summary.assignmentsUpserted += 1;

          notifyAssignmentUpdated(req.app.get('io'), {
            studentId: student._id,
            assignment: { bus: bus._id, stop: stopId }
          });
        }

        const io = req.app.get('io');
        if (io) {
          await notifyBusDriverAssigned(io, { bus });
          await notifyRouteChange(io, {
            event: createdRouteId ? 'route:created' : 'route:updated',
            routeId: route._id,
            route,
            extraBusIds: [bus._id]
          });
        }

        details.push({
          busCode: group.busCode,
          busId: bus._id,
          driverUsername: driver.username,
          routeName: route.name,
          stopCount: embeddedStops.length,
          studentCount: group.studentAssignments.length,
          status: existingBus ? 'updated' : 'created'
        });
      } catch (unitError) {
        if (createdStopIds.length) {
          await Stop.deleteMany({ _id: { $in: createdStopIds } }).catch(() => {});
        }
        if (createdRouteId) {
          await Route.findByIdAndDelete(createdRouteId).catch(() => {});
        }
        if (createdDriverId) {
          await User.findByIdAndDelete(createdDriverId).catch(() => {});
          const idx = createdCredentials.findIndex((c) => c.busCode === group.busCode);
          if (idx !== -1) createdCredentials.splice(idx, 1);
          summary.driversCreated = Math.max(0, summary.driversCreated - 1);
        }

        summary.failedCount += 1;
        errors.push({
          busCode: group.busCode,
          reason: unitError.message || 'Import failed for this bus unit'
        });
        details.push({
          busCode: group.busCode,
          status: 'failed',
          reason: unitError.message
        });
      }
    }

    return res.status(200).json({
      message: 'Transport import completed.',
      summary,
      createdCredentials,
      credentialsCsv: createdCredentials.length ? buildCredentialsCsv(createdCredentials) : '',
      verificationRequired,
      conflicts: analysis.conflicts,
      warnings: analysis.warnings,
      errors,
      details
    });
  } catch (error) {
    console.error('confirmTransportImport error:', error);
    return res.status(error.status || 500).json({
      message: error.message || 'Failed to import transport file'
    });
  }
};

const clearAllTransportData = async (req, res) => {
  try {
    const ongoingTrips = await Trip.countDocuments({ status: 'ONGOING' });
    if (ongoingTrips > 0) {
      return res.status(400).json({
        message: 'Cannot clear transport data while trips are ongoing. End active trips first.'
      });
    }

    const includeStudents = req.query.includeStudents === 'true' || req.body?.includeStudents === true;

    const [affectedDrivers, affectedAssignments] = await Promise.all([
      User.find({ role: 'driver' }, '_id').lean(),
      StudentAssignment.find({}, 'student').lean()
    ]);
    const affectedUserIds = [
      ...affectedDrivers.map((d) => d._id),
      ...affectedAssignments.map((a) => a.student)
    ];

    const [assignmentsRes, stopsRes, routesRes, busesRes, driversRes, studentsRes] = await Promise.all([
      StudentAssignment.deleteMany({}),
      Stop.deleteMany({}),
      Route.deleteMany({}),
      Bus.deleteMany({}),
      User.deleteMany({ role: 'driver' }),
      includeStudents ? User.deleteMany({ role: 'student' }) : Promise.resolve({ deletedCount: 0 })
    ]);

    const io = req.app.get('io');
    if (io) {
      emitToUsers(io, affectedUserIds, 'route:deleted', {
        cleared: true,
        timestamp: Date.now()
      });
      io.to('admin_room').emit('route:deleted', { cleared: true, timestamp: Date.now() });
    }

    return res.json({
      message: 'All transport records cleared.',
      deleted: {
        assignments: assignmentsRes.deletedCount || 0,
        stops: stopsRes.deletedCount || 0,
        routes: routesRes.deletedCount || 0,
        buses: busesRes.deletedCount || 0,
        drivers: driversRes.deletedCount || 0,
        students: studentsRes.deletedCount || 0
      }
    });
  } catch (error) {
    console.error('clearAllTransportData error:', error);
    return res.status(500).json({ message: 'Failed to clear transport data', error: error.message });
  }
};

module.exports = {
  previewTransportImport,
  confirmTransportImport,
  clearAllTransportData
};
