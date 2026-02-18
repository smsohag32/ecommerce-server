// middlewares/validateDto.js

require("reflect-metadata");
const { metadataKey } = require("../utils/validator");

function validateDto(DtoClass) {
   return (req, res, next) => {
      const dto = Object.assign(new DtoClass(), req.body);
      const allRules = dto.constructor[metadataKey] || {};

      console.log(allRules);

      const errors = {};

      const mapError = new Map();

      for (const [prop, rules] of Object.entries(allRules)) {
         console.log(prop, rules);
         return;
         for (const { ruleFn, message } of rules) {
            const value = dto[prop];
            if (!ruleFn(value)) {
               errors[prop] = message;
               break;
            }
         }
      }

      // Use Object.keys to see if there are any error entries
      if (Object.keys(errors).length > 0) {
         return res.status(400).json({ errors });
      }

      req.body = dto;
      next();
   };
}

module.exports = { validateDto };
