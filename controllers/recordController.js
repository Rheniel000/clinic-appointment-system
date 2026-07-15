const db = require('../config/db');

// Medical Records
exports.viewMedicalRecords = (req, res) => {
  db.query('SELECT * FROM medical_records WHERE patientId=?', [req.user.id], (err, records) => {
    if (err) return res.status(500).send('Database error');
    res.render('patient-records', { user: req.user, records });
  });
};

exports.updateMedicalRecord = (req, res) => {
  const { patientId, notes } = req.body;
  db.query('INSERT INTO medical_records (patientId, doctorId, notes) VALUES (?, ?, ?)', [patientId, req.user.id, notes], (err) => {
    if (err) return res.status(500).send('Database error');
    res.redirect('/doctor/dashboard');
  });
};

// Prescriptions
exports.viewPrescriptions = (req, res) => {
  db.query('SELECT * FROM prescriptions WHERE patientId=? ORDER BY issuedAt DESC', [req.user.id], (err, prescriptions) => {
    if (err) return res.status(500).send('Database error');
    res.render('patient-prescriptions', { user: req.user, prescriptions });
  });
};

exports.addPrescription = (req, res) => {
  const { patientId, medication, dosage, instructions } = req.body;
  db.query(
    'INSERT INTO prescriptions (patientId, doctorId, medication, dosage, instructions) VALUES (?, ?, ?, ?, ?)',
    [patientId, req.user.id, medication, dosage, instructions],
    (err) => {
      if (err) return res.status(500).send('Database error');
      res.redirect('/doctor/dashboard');
    }
  );
};
