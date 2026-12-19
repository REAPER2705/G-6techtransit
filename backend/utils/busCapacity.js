const Bus = require('../models/Bus');
const StudentAssignment = require('../models/StudentAssignment');

const checkBusCapacity = async (busId, excludeStudentId = null) => {
  if (!busId) {
    return { allowed: false, status: 400, message: 'Bus is required' };
  }

  const bus = await Bus.findById(busId, 'name numberPlate capacity').lean();
  if (!bus) {
    return { allowed: false, status: 404, message: 'Bus not found' };
  }

  const capacity = Number(bus.capacity) > 0 ? Number(bus.capacity) : 40;
  const query = { bus: busId };
  if (excludeStudentId) {
    query.student = { $ne: excludeStudentId };
  }

  const currentCount = await StudentAssignment.countDocuments(query);
  if (currentCount >= capacity) {
    return {
      allowed: false,
      status: 400,
      code: 'BUS_FULL',
      busName: bus.name,
      capacity,
      currentCount,
      message: `Bus ${bus.name || ''} is full (${currentCount}/${capacity}). Please assign a different bus.`.replace(/\s+/g, ' ').trim()
    };
  }

  return { allowed: true, bus, capacity, currentCount };
};

module.exports = { checkBusCapacity };
