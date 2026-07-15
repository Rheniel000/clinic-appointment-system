const db = require('../config/db');
const bcrypt = require('bcrypt');

// ======================
// ADMIN DASHBOARD
// ======================
exports.getDashboard = (req, res) => {

    if (!req.session.user || req.session.user.role !== "admin") {
        return res.redirect("/admin/login");
    }

    db.query(
        "SELECT COUNT(*) AS totalDoctors FROM users WHERE role='doctor'",
        (err, doctors) => {

            db.query(
                "SELECT COUNT(*) AS totalPatients FROM users WHERE role='patient'",
                (err2, patients) => {

                    db.query(
                        "SELECT COUNT(*) AS totalAppointments FROM appointments",
                        (err3, appointments) => {

                            db.query(
                                "SELECT COUNT(*) AS totalRecords FROM medical_records",
                                (err4, records) => {

                                    res.render("adminDashboard", {

                                        user: req.session.user,

                                        totalDoctors: doctors[0].totalDoctors,

                                        totalPatients: patients[0].totalPatients,

                                        totalAppointments: appointments[0].totalAppointments,

                                        totalRecords: records[0].totalRecords

                                    });

                                }
                            );

                        }
                    );

                }
            );

        }
    );

};

// ======================
// VIEW DOCTORS
// ======================

exports.viewDoctors = (req, res) => {

    db.query(

        'SELECT * FROM users WHERE role="doctor" ORDER BY firstName ASC',

        (err, doctors) => {

            if (err) {

                console.log(err);

                return res.redirect('/admin/dashboard');

            }

            res.render("adminDoctorList", {

                doctors

            });

        }

    );

};
// =======================================
// VIEW ALL PATIENTS
// =======================================

exports.viewPatients = (req, res) => {

    if (!req.session.user || req.session.user.role !== "admin") {
        return res.redirect("/admin/login");
    }

    db.query(

        `SELECT
            id,
            firstName,
            lastName,
            username,
            email,
            phoneNumber,
            isVerified,
            isActive
        FROM users
        WHERE role='patient'
        ORDER BY firstName ASC`,

        (err, patients) => {

            if (err) {

                console.log(err);

                patients = [];

            }

            res.render("adminPatients", {

                user: req.session.user,

                patients

            });

        }

    );

};
// =======================================
// VIEW ALL APPOINTMENTS
// =======================================

exports.viewAppointments = (req, res) => {

    if (!req.session.user || req.session.user.role !== "admin") {
        return res.redirect("/admin/login");
    }

    db.query(

        `SELECT

            appointments.*,

            p.firstName AS patientFirst,
            p.lastName AS patientLast,

            d.firstName AS doctorFirst,
            d.lastName AS doctorLast

        FROM appointments

        INNER JOIN users p
            ON appointments.patientId = p.id

        INNER JOIN users d
            ON appointments.doctorId = d.id

        ORDER BY appointments.date DESC,
                 appointments.time DESC`,

        (err, appointments) => {

            if (err) {

                console.log(err);

                appointments = [];

            }

            res.render("adminAppointments", {

                user: req.session.user,

                appointments

            });

        }

    );

};
// ======================
// VIEW MEDICAL RECORDS
// ======================

exports.viewMedicalRecords = (req, res) => {

    if (!req.session.user || req.session.user.role !== "admin") {
        return res.redirect("/admin/login");
    }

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

        ORDER BY medical_records.createdAt DESC`,

        (err, records) => {

            if (err) {

                console.log(err);

                records = [];

            }

            res.render("adminMedicalRecords", {

                user: req.session.user,

                records

            });

        }

    );

};
// ======================
// ADD DOCTOR
// ======================

exports.addDoctor = async (req,res)=>{

const bcrypt=require("bcryptjs");

const{

firstName,
lastName,
username,
email,
password,
phoneNumber,
birthday,
specialization

}=req.body;

const hashedPassword=await bcrypt.hash(password,10);

db.query(

`INSERT INTO users
(firstName,lastName,username,email,password,
phoneNumber,birthday,role,specialization,
isVerified,isActive)

VALUES(?,?,?,?,?,?,?,?,?,?,?)`,

[
firstName,
lastName,
username,
email,
hashedPassword,
phoneNumber,
birthday,
"doctor",
specialization,
1,
1
],

(err)=>{

if(err){

console.log(err);

return res.redirect("/admin/doctors");

}

res.redirect("/admin/doctors");

}

);

};