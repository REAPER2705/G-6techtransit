const Bus = require('../models/Bus');
const StudentAssignment = require('../models/StudentAssignment');

const emitToUsers = (io, userIds = [], event, payload) => {
  if (!io) return;
  const uniqueIds = new Set(
    userIds
      .filter(Boolean)
      .map((id) => id.toString())
  );
  uniqueIds.forEach((userId) => {
    io.to(`user_${userId}`).emit(event, payload);
  });
};

const notifyRouteChange = async (io, { event, routeId, route = null, extraBusIds = [] }) => {
  if (!io || !routeId) return;
  try {
    const buses = await Bus.find({ route: routeId }, '_id driver').lean();
    const busIdSet = new Set(buses.map((b) => b._id.toString()));
    extraBusIds.filter(Boolean).forEach((id) => busIdSet.add(id.toString()));
    if (route?.bus) {
      busIdSet.add(route.bus.toString());
    }

    const busIds = Array.from(busIdSet);
    const driverIds = buses.map((b) => b.driver).filter(Boolean);

    let studentIds = [];
    if (busIds.length > 0) {
      const assignments = await StudentAssignment.find({ bus: { $in: busIds } }, 'student').lean();
      studentIds = assignments.map((a) => a.student).filter(Boolean);
    }

    const payload = {
      routeId: routeId.toString(),
      busIds,
      route: route ? { _id: route._id, name: route.name } : null,
      timestamp: Date.now()
    };

    emitToUsers(io, [...driverIds, ...studentIds], event, payload);
    io.to('admin_room').emit(event, payload);
  } catch (err) {
    console.error(`[SocketEvents] Failed to emit ${event}:`, err.message);
  }
};

const notifyBusDriverAssigned = async (io, { bus, previousDriverId = null, previousRouteId = null, deleted = false }) => {
  if (!io || !bus) return;
  try {
    const busId = bus._id?.toString() || bus.toString();
    const currentDriverId = deleted ? null : (bus.driver?._id || bus.driver || null);
    const currentRouteId = deleted ? null : (bus.route?._id || bus.route || null);

    const driverTargets = [currentDriverId, previousDriverId].filter(Boolean);
    const payload = {
      busId,
      driverId: currentDriverId ? currentDriverId.toString() : null,
      routeId: currentRouteId ? currentRouteId.toString() : null,
      deleted,
      timestamp: Date.now()
    };

    emitToUsers(io, driverTargets, 'bus:driver-assigned', payload);
    io.to('admin_room').emit('bus:driver-assigned', payload);

    const routeChanged =
      deleted ||
      (previousRouteId ? previousRouteId.toString() : null) !== (currentRouteId ? currentRouteId.toString() : null);

    if (routeChanged) {
      const assignments = await StudentAssignment.find({ bus: busId }, 'student').lean();
      const studentIds = assignments.map((a) => a.student).filter(Boolean);
      const routeEvent = deleted ? 'route:deleted' : 'route:updated';
      emitToUsers(io, studentIds, routeEvent, {
        busId,
        routeId: currentRouteId ? currentRouteId.toString() : null,
        timestamp: Date.now()
      });
    }
  } catch (err) {
    console.error('[SocketEvents] Failed to emit bus:driver-assigned:', err.message);
  }
};

const notifyAssignmentUpdated = (io, { studentId, assignment = null, deleted = false }) => {
  if (!io || !studentId) return;
  const payload = {
    studentId: studentId.toString(),
    busId: deleted ? null : (assignment?.bus?._id || assignment?.bus || null)?.toString() || null,
    stopId: deleted ? null : (assignment?.stop?._id || assignment?.stop || null)?.toString() || null,
    deleted,
    timestamp: Date.now()
  };
  emitToUsers(io, [studentId], 'assignment:updated', payload);
  io.to('admin_room').emit('assignment:updated', payload);
};

module.exports = {
  emitToUsers,
  notifyRouteChange,
  notifyBusDriverAssigned,
  notifyAssignmentUpdated
};
