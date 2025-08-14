const path = require("path");
const fs = require("fs");
const Datastore = require("@seald-io/nedb");

const dataDir = path.join(__dirname, "data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const filename = path.join(dataDir, "pacientes.db");

let pacientesDB = new Datastore({
  filename,
  autoload: true,
  onload: (err) => {
    if (err) {
      try {
        const backup = filename + ".corrupt-" + Date.now();
        fs.renameSync(filename, backup);
        console.warn(`⚠️ DB corrompido renomeado para: ${backup}. Recriando DB...`);
      } catch (e) {
        console.warn("⚠️ Falha ao renomear DB corrompido:", e.message);
      }
      pacientesDB = new Datastore({ filename, autoload: true });
    }
  },
  corruptAlertThreshold: 0.1,
});

module.exports = {
  get db() {
    return pacientesDB;
  },
};
