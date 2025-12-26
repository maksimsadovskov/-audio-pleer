const users = [];
const favorites = {};

const User = {
  create: (username, password) => {
    const user = { username, password };
    users.push(user);
    favorites[username] = [];
    return user;
  },

  find: (username) => {
    return users.find((user) => user.username === username);
  },

  addFavorite: (username, trackId) => {
    if (!favorites[username]) {
      favorites[username] = [];
    }
    const trackIdNum = Number(trackId);
    if (!favorites[username].includes(trackIdNum)) {
      favorites[username].push(trackIdNum);
    }
    console.log(`User.addFavorite: username=${username}, trackId=${trackId}, favorites[${username}]=`, favorites[username]);
  },

  removeFavorite: (username, trackId) => {
    if (!favorites[username]) {
      favorites[username] = [];
      return;
    }
    const trackIdNum = Number(trackId);
    const index = favorites[username].indexOf(trackIdNum);
    if (index > -1) {
      favorites[username].splice(index, 1);
    }
    console.log(`User.removeFavorite: username=${username}, trackId=${trackId}, favorites[${username}]=`, favorites[username]);
  },

  getFavorites: (username) => {
    const result = favorites[username] || [];
    console.log(`User.getFavorites: username=${username}, favorites[${username}]=`, result);
    return result;
  },
};

module.exports = User;
