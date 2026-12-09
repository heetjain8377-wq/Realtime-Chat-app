const ROOMS = ["General", "Random", "Tech"];

function canAccessRoom(room, userId) {
  if (typeof room !== "string") return false;

  if (ROOMS.includes(room)) return true;

  if (room.startsWith("dm:")) {
    const parts = room.split(":");

    if (userId === parts[1] || userId === parts[2]) {
      return true;
    }
  }

  return false;
}

module.exports = { ROOMS, canAccessRoom };