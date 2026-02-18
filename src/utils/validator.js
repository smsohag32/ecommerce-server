
const metadataKey = Symbol("validationRules");

function registerRule(target, propertyKey, ruleFn, message) {
   const ctor = target.constructor;
   if (!ctor[metadataKey]) ctor[metadataKey] = {};
   if (!ctor[metadataKey][propertyKey]) ctor[metadataKey][propertyKey] = [];
   ctor[metadataKey][propertyKey].push({ ruleFn, message });
}

function IsNotEmpty(message = "Field should not be empty.") {
   return (target, propertyKey) => {
      registerRule(
         target,
         propertyKey,
         (v) => v !== null && v !== undefined && String(v).trim() !== "",
         message
      );
   };
}

function MinLength(min, message = `Must be at least ${min} characters.`) {
   return (target, propertyKey) => {
      registerRule(target, propertyKey, (v) => typeof v === "string" && v.length >= min, message);
   };
}

function IsEmail(message = "Must be a valid email.") {
   const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
   return (target, propertyKey) => {
      registerRule(
         target,
         propertyKey,
         (v) => typeof v === "string" && emailRegex.test(v),
         message
      );
   };
}

module.exports = {
   metadataKey,
   IsNotEmpty,
   MinLength,
   IsEmail,
};
