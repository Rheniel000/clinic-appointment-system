const db = require('../config/db');
const PDFDocument = require("pdfkit");

// ===============================
// DOCTOR DASHBOARD
// ===============================
exports.getDashboard = (req, res) => {

    if (!req.session.user || req.session.user.role !== "doctor") {
        return res.redirect("/doctor/login");
    }

    const doctorId = req.session.user.id;

    db.query(

        `SELECT
            appointments.*,
            users.firstName,
            users.lastName
        FROM appointments
        INNER JOIN users
        ON appointments.patientId = users.id
        WHERE appointments.doctorId=?
        ORDER BY appointments.date ASC,
                 appointments.time ASC`,

        [doctorId],

        (err, appointments) => {

            if (err) {

                console.log(err);

                appointments = [];

            }

            db.query(

                `SELECT

                SUM(status='Pending') AS pending,

                SUM(status='Confirmed') AS confirmed,

                SUM(status='Completed') AS completed

                FROM appointments

                WHERE doctorId=?`,

                [doctorId],

                (err2, stats) => {

                    if (err2) {

                        console.log(err2);

                    }

                    db.query(

                        `SELECT COUNT(*) AS totalRecords
                         FROM medical_records
                         WHERE doctorId=?`,

                        [doctorId],

                        (err3, recordResult) => {

                            if (err3) {

                                console.log(err3);

                            }

                            res.render("doctorDashboard", {

                                user: req.session.user,

                                appointments,

                                pending: stats[0].pending || 0,

                                confirmed: stats[0].confirmed || 0,

                                completed: stats[0].completed || 0,

                                totalRecords: recordResult[0].totalRecords || 0

                            });

                        }

                    );

                }

            );

        }

    );

};

// ===============================
// APPROVE APPOINTMENT
// ===============================
exports.approveAppointment = (req, res) => {

    const appointmentId = req.body.appointmentId;

    console.log("Appointment ID:", appointmentId);

    db.query(
        "UPDATE appointments SET status='Confirmed' WHERE id=?",
        [appointmentId],
        (err, result) => {

            console.log("ERROR:", err);
            console.log("RESULT:", result);

            res.redirect("/doctor/dashboard");

        }
    );

};

// ===============================
// DECLINE APPOINTMENT
// ===============================
exports.declineAppointment = (req, res) => {

    const appointmentId = req.body.appointmentId;

    db.query(
    "UPDATE appointments SET status='Cancelled' WHERE id=?",
    [appointmentId],
    (err, result) => {
        console.log(err);
        console.log(result);
        res.redirect("/doctor/dashboard");
    }
);

};

// ===============================
// ADD MEDICAL RECORD
// ===============================
exports.addMedicalRecord = (req, res) => {

    const {
        appointmentId,
        patientId,
        diagnosis,
        treatment,
        prescription
    } = req.body;

    const doctorId = req.session.user.id;

    db.query(
        `INSERT INTO medical_records
        (
            appointmentId,
            patientId,
            doctorId,
            diagnosis,
            treatment,
            prescription
        )
        VALUES (?,?,?,?,?,?)`,
        [
            appointmentId,
            patientId,
            doctorId,
            diagnosis,
            treatment,
            prescription
        ],
        (err) => {

            if (err) {
                console.log(err);
                return res.send(err);
            }

            res.redirect("/doctor/dashboard");

        }
    );

};

// ===============================
// PDF PLACEHOLDER
// ===============================
exports.exportMedicalRecordPDF = (req, res) => {

    const recordId = req.params.recordId;

    db.query(

        `SELECT
            medical_records.*,
            patient.firstName AS patientFirstName,
            patient.lastName AS patientLastName,

            doctor.firstName AS doctorFirstName,
            doctor.lastName AS doctorLastName,
            doctor.specialization

        FROM medical_records

        INNER JOIN users AS patient
        ON medical_records.patientId = patient.id

        INNER JOIN users AS doctor
        ON medical_records.doctorId = doctor.id

        WHERE medical_records.id = ?`,

        [recordId],

        (err, rows) => {

            if (err || rows.length === 0) {

                console.log(err);

                return res.send("Medical record not found.");

            }

            const record = rows[0];

            const doc = new PDFDocument();

            res.setHeader(
                "Content-Type",
                "application/pdf"
            );

            res.setHeader(
                "Content-Disposition",
                `attachment; filename=MedicalRecord_${record.id}.pdf`
            );

            doc.pipe(res);

            doc
                .fontSize(22)
                .text("Rural Health Clinic", {
                    align: "center"
                });

            doc.moveDown();

            doc
                .fontSize(16)
                .text("Medical Record", {
                    align: "center"
                });

            doc.moveDown(2);

            doc.fontSize(12);

            doc.text(`Record ID: ${record.id}`);
            doc.text(`Date: ${new Date(record.createdAt).toLocaleDateString()}`);

            doc.moveDown();

            doc.text(
                `Patient: ${record.patientFirstName} ${record.patientLastName}`
            );

            doc.text(
                `Doctor: Dr. ${record.doctorFirstName} ${record.doctorLastName}`
            );

            doc.text(
                `Specialization: ${record.specialization || "General Physician"}`
            );

            doc.moveDown();

            doc.fontSize(14).text("Diagnosis");

            doc.fontSize(12).text(record.diagnosis);

            doc.moveDown();

            doc.fontSize(14).text("Treatment");

            doc.fontSize(12).text(record.treatment);

            doc.moveDown();

            doc.fontSize(14).text("Prescription");

            doc.fontSize(12).text(record.prescription);

            doc.moveDown(2);

            doc.text("-------------------------------------------");

            doc.text(
                "Generated by Rural Health Clinic Management System",
                {
                    align: "center"
                }
            );

            doc.end();

        }

    );

};
// ===============================
// DOCTOR PROFILE
// ===============================

exports.getProfile = (req, res) => {

    if (!req.session.user || req.session.user.role !== "doctor") {
        return res.redirect("/doctor/login");
    }

    db.query(

        "SELECT * FROM users WHERE id=?",

        [req.session.user.id],

        (err, rows) => {

            if (err) {

                console.log(err);

                return res.redirect("/doctor/dashboard");

            }

            res.render("doctorProfile", {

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
        birthday,
        specialization

    } = req.body;

    db.query(

        `UPDATE users
        SET
            firstName=?,
            lastName=?,
            phoneNumber=?,
            birthday=?,
            specialization=?
        WHERE id=?`,

        [

            firstName,
            lastName,
            phoneNumber,
            birthday,
            specialization,
            req.session.user.id

        ],

        (err) => {

            if (err) {

                console.log(err);

            }

            res.redirect("/doctor/profile");

        }

    );

};
// ===============================
// DOCTOR MEDICAL RECORDS
// ===============================

exports.getMedicalRecords = (req, res) => {

    if (!req.session.user || req.session.user.role !== "doctor") {
        return res.redirect("/doctor/login");
    }

    const doctorId = req.session.user.id;

    db.query(

        `SELECT

            medical_records.*,

            users.firstName,

            users.lastName

        FROM medical_records

        INNER JOIN users

        ON medical_records.patientId = users.id

        WHERE medical_records.doctorId = ?

        ORDER BY medical_records.createdAt DESC`,

        [doctorId],

        (err, records) => {

            if (err) {

                console.log(err);

                records = [];

            }

            res.render("doctorMedicalRecords", {

                user: req.session.user,

                medicalRecords: records

            });

        }

    );

};
// ===============================
// DOCTOR SCHEDULE
// ===============================

exports.getSchedule = (req, res) => {

    if (!req.session.user || req.session.user.role !== "doctor") {
        return res.redirect("/doctor/login");
    }

    const doctorId = req.session.user.id;

    db.query(

        `SELECT

            appointments.*,

            users.firstName,

            users.lastName

        FROM appointments

        INNER JOIN users

        ON appointments.patientId = users.id

        WHERE appointments.doctorId=?

        AND appointments.status='Confirmed'

        ORDER BY appointments.date ASC,
                 appointments.time ASC`,

        [doctorId],

        (err, appointments) => {

            if (err) {

                console.log(err);

                appointments = [];

            }

            res.render("doctorSchedule", {

                user: req.session.user,

                appointments

            });

        }

    );

};
// ===============================
// DOCTOR PRESCRIPTIONS
// ===============================

exports.getPrescriptions = (req, res) => {

    if (!req.session.user || req.session.user.role !== "doctor") {
        return res.redirect("/doctor/login");
    }

    const doctorId = req.session.user.id;

    db.query(

        `SELECT

            medical_records.*,

            users.firstName,

            users.lastName

        FROM medical_records

        INNER JOIN users

        ON medical_records.patientId = users.id

        WHERE medical_records.doctorId = ?

        ORDER BY medical_records.createdAt DESC`,

        [doctorId],

        (err, prescriptions) => {

            if (err) {

                console.log(err);

                prescriptions = [];

            }

            res.render("doctorPrescriptions", {

                user: req.session.user,

                prescriptions

            });

        }

    );

};