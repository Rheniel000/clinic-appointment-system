const db = require('../config/db');

exports.manageSchedule = (req, res) => {
  const { date, time } = req.body;
  db.query('INSERT INTO schedules (doctorId, date, time) VALUES (?, ?, ?)', [req.user.id, date, time], (err) => {
    if (err) return res.status(500).send('Database error');
    res.redirect('/doctor/dashboard');
  });
};

exports.bookAppointment = (req, res) => {
  const { doctorId, date, reason } = req.body;
  db.query('INSERT INTO appointments (patientId, doctorId, date, reason) VALUES (?, ?, ?, ?)', [req.user.id, doctorId, date, reason], (err) => {
    if (err) return res.status(500).send('Database error');
    res.redirect('/patient/dashboard');
  });
};
