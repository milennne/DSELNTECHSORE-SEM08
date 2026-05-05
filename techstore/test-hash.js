const bcrypt = require('bcryptjs');

(async () => {
  console.log("Ejecutando hash..."); // 👈 prueba
  const password = "Password123!";
  const hash = await bcrypt.hash(password, 10);
  console.log("HASH:", hash);
})();