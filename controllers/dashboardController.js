const db = require('../config/db');

exports.doctorDashboard = (req, res) => {
  db.query("SELECT COUNT(*) AS patientCount FROM users WHERE role='patient'", (err, countResults) => {
    if (err) return res.render('doctor-dashboard', { user: null, patientCount: 0, appointments: [], error: 'Database error.' });

    db.query('SELECT firstName,lastName,email FROM users WHERE id=?', [req.user.id], (err2, doctorResults) => {
      if (err2 || doctorResults.length === 0) return res.render('doctor-dashboard', { user: null, patientCount: countResults[0].patientCount, appointments: [], error: 'Could not load doctor info.' });

      db.query('SELECT * FROM appointments WHERE doctorId=? ORDER BY date DESC', [req.user.id], (aErr, appointmentResults) => {
        if (aErr) appointmentResults = [];
        res.render('doctor-dashboard', { user: doctorResults[0], patientCount: countResults[0].patientCount, appointments: appointmentResults, error: null });
      });
    });
  });
};

exports.patientDashboard = (req, res) => {
  db.query('SELECT firstName,lastName,email FROM users WHERE id=?', [req.user.id], (err, userResults) => {
    if (err || userResults.length === 0) return res.render('patient-dashboard', { user: null, appointments: [], error: 'Could not load profile.' });

    const user = userResults[0];
    db.query('SELECT * FROM appointments WHERE patientId=? ORDER BY date DESC', [req.user.id], (aErr, appointmentResults) => {
      if (aErr) appointmentResults = [];
      res.render('patient-dashboard', { user, appointments: appointmentResults, error: null });
    });
  });
};
