const db = require('../config/db');

// ===============================
// PATIENT DASHBOARD
// ===============================

exports.getDashboard = (req, res) => {

    if (!req.session.user || req.session.user.role !== "patient") {
        return res.redirect("/login");
    }

    const patientId = req.session.user.id;

    db.query(

        "SELECT * FROM appointments WHERE patientId=? ORDER BY date DESC",

        [patientId],

        (err, appointments) => {

            if (err) appointments = [];

            db.query(

                "SELECT * FROM prescriptions WHERE patientId=?",

                [patientId],

                (err2, prescriptions) => {

                    if (err2) prescriptions = [];

                    db.query(

                        "SELECT COUNT(*) AS total FROM medical_records WHERE patientId=?",

                        [patientId],

                        (err3, result) => {

                            if (err3) {

                                console.log(err3);

                            }

                            res.render("patientDashboard", {

                                user: req.session.user,

                                appointments,

                                prescriptions,

                                medicalRecordCount: result[0].total

                            });

                        }

                    );

                }

            );

        }

    );

};

// ===============================
// PATIENT MEDICAL RECORDS
// ===============================

exports.getRecords = (req, res) => {

    if (!req.session.user || req.session.user.role !== "patient") {
        return res.redirect("/login");
    }

    const patientId = req.session.user.id;

    db.query(

        `SELECT
            medical_records.*,
            users.firstName,
            users.lastName,
            users.specialization

        FROM medical_records

        INNER JOIN users
        ON medical_records.doctorId = users.id

        WHERE medical_records.patientId = ?

        ORDER BY medical_records.createdAt DESC`,

        [patientId],

        (err, records) => {

            if (err) {
                console.log(err);
                records = [];
            }

            res.render("patientRecords", {
                user: req.session.user,
                medicalRecords: records
            });

        }

    );

};

// ===============================
// SHOW APPOINTMENT FORM
// ===============================

exports.showAppointmentForm = (req, res) => {

    if (!req.session.user || req.session.user.role !== "patient") {
        return res.redirect("/login");
    }

    db.query(

        `SELECT
            id,
            firstName,
            lastName,
            specialization

        FROM users

        WHERE role='doctor'
        AND isVerified=1
        AND isActive=1

        ORDER BY firstName`,

        (err, doctors) => {

            if (err) {

                console.log(err);

                doctors = [];

            }

            res.render("bookAppointment", {

                user: req.session.user,

                doctors

            });

        }

    );

};

// ===============================
// BOOK APPOINTMENT
// ===============================

exports.bookAppointment = (req, res) => {

    if (!req.session.user || req.session.user.role !== "patient") {
        return res.redirect("/login");
    }

    const {
        doctorId,
        date,
        time,
        reason
    } = req.body;

    const patientId = req.session.user.id;

    // Check if the doctor already has an appointment at the selected time
    db.query(

        `SELECT * FROM appointments
         WHERE doctorId = ?
         AND date = ?
         AND time = ?
         AND status != 'Cancelled'`,

        [doctorId, date, time],

        (err, rows) => {

            if (err) {
                console.log(err);
                return res.redirect("/patient/appointment");
            }

            if (rows.length > 0) {

                return res.send("This doctor already has an appointment at that time.");

            }

            // Doctor is available, insert the appointment
            db.query(

                `INSERT INTO appointments
                (
                    patientId,
                    doctorId,
                    date,
                    time,
                    reason,
                    status
                )
                VALUES (?, ?, ?, ?, ?, 'Pending')`,

                [
                    patientId,
                    doctorId,
                    date,
                    time,
                    reason
                ],

                (err) => {

                    if (err) {

                        console.log(err);

                        return res.redirect("/patient/appointment");

                    }

                    res.redirect("/patient/dashboard");

                }

            );

        }

    );

};
// ===============================
// PATIENT PROFILE
// ===============================

exports.getProfile = (req, res) => {

    if (!req.session.user || req.session.user.role !== "patient") {
        return res.redirect("/login");
    }

    db.query(

        "SELECT * FROM users WHERE id=?",

        [req.session.user.id],

        (err, rows) => {

            if (err) {

                console.log(err);

                return res.redirect("/patient/dashboard");

            }

            res.render("patientProfile", {

                user: rows[0]

            });

        }

    );

};

// ===============================
// UPDATE PROFILE
// ===============================

exports.updateProfile = (req, res) => {

    const {

        firstName,
        lastName,
        phoneNumber,
        birthday

    } = req.body;

    db.query(

        `UPDATE users
        SET
        firstName=?,
        lastName=?,
        phoneNumber=?,
        birthday=?
        WHERE id=?`,

        [

            firstName,
            lastName,
            phoneNumber,
            birthday,
            req.session.user.id

        ],

        (err) => {

            if (err) {

                console.log(err);

            }

            res.redirect("/patient/profile");

        }

    );

};