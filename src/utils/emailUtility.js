const nodemailer = require("nodemailer");

const sendEmail = async (options) => {
   const transporter = nodemailer.createTransport({
      host: "zbazarbd.com",
      port: 465,
      secure: true,
      auth: {
         user: "info@zbazarbd.com",
         pass: "S.hO8XMF_q[Y",
      },
      tls: {
         rejectUnauthorized: false,
      },
   });

   const mailOptions = {
      from: `"zbazarbd" <info@zbazarbd.com>`,
      to: options.email,
      subject: options.subject,
      text: options.message,
      html: options.html,
      attachments: options.attachments,
   };

   await transporter.sendMail(mailOptions);
};

module.exports = sendEmail;
