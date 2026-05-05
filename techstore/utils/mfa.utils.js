const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false, // 🔥 importante
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// 🔢 generar código
const generarCodigo = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// 📧 enviar código
const enviarCodigo = async (email, codigo) => {
  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: email,
    subject: 'Código de verificación MFA',
    text: `Tu código es: ${codigo}. Expira en 5 minutos.`
  });
};

module.exports = {
  generarCodigo,
  enviarCodigo
};