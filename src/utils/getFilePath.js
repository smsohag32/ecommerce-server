const getFilePath = (file) => {
   if (!file) return null;
   return `/${file.path.replace(/\\/g, "/")}`;
};

module.exports = getFilePath;
