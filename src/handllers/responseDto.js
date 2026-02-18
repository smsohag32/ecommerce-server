const responseDto = (status, message, data = null) => ({
   status,
   message,
   data,
});

module.exports = responseDto;
