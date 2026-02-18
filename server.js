const dotenv = require("dotenv");
dotenv.config();

const { app } = require("./src/app.js");

const port = process.env.PORT || 3500;

app
   .listen
   (port, async () => {
      console.log(`Server is running on port ${port}`);
   }
   );
