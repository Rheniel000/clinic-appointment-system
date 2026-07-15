const { validationResult } = require("express-validator");
const db = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const nodemailer = require("nodemailer");

// =====================================================
// HELPER
// =====================================================

function getRoleFromEmail(email) {

    if (email.endsWith("@gmail.com"))
        return "patient";

    if (email.endsWith("@ntc.edu.ph"))
        return "doctor";

    return null;

}

// =====================================================
// REGISTER PAGE
// =====================================================

exports.showRegister = (req, res) => {

    res.render("register", {

        errors: [],
        oldInput: {},
        message: null

    });

};

// =====================================================
// LOGIN PAGE
// =====================================================

exports.showLogin = (req, res) => {

    res.render("login", {

        errors: [],
        message: null

    });

};

// =====================================================
// REGISTER
// =====================================================

exports.register = async (req, res) => {

    const errors = validationResult(req);

    if (!errors.isEmpty()) {

        return res.render("register", {

            errors: errors.array(),
            oldInput: req.body,
            message: null

        });

    }

    const {

        firstName,
        lastName,
        username,
        email,
        password,
        confirmPassword,
        phoneNumber,
        birthday

    } = req.body;

    if (password !== confirmPassword) {

        return res.render("register", {

            errors: [{ msg: "Passwords do not match." }],
            oldInput: req.body,
            message: null

        });

    }

    const role = getRoleFromEmail(email);

    if (!role) {

        return res.render("register", {

            errors: [{
                msg: "Only @gmail.com accounts are allowed for Patients and @ntc.edu.ph accounts for Doctors."
            }],
            oldInput: req.body,
            message: null

        });

    }

    db.query(

        `SELECT id
         FROM users
         WHERE email=? OR username=? OR phoneNumber=?`,

        [

            email,
            username,
            phoneNumber

        ],

        async (err, rows) => {

            if (err) {

                console.log(err);

                return res.render("register", {

                    errors: [{ msg: "Database error." }],
                    oldInput: req.body,
                    message: null

                });

            }

            if (rows.length > 0) {

                return res.render("register", {

                    errors: [{
                        msg: "Email, Username or Phone Number already exists."
                    }],
                    oldInput: req.body,
                    message: null

                });

            }

            try {

                const hashedPassword = await bcrypt.hash(password, 12);

                const verifyCode =
                    crypto.randomInt(100000, 999999).toString();

                db.query(

    `INSERT INTO users
    (
        firstName,
        lastName,
        username,
        email,
        password,
        role,
        phoneNumber,
        birthday,
        isVerified,
        verifyCode,
        isActive
    )

    VALUES
    (?,?,?,?,?,?,?,?,?,?,?)`,

    [
        firstName,
        lastName,
        username,
        email,
        hashedPassword,
        "patient",
        phoneNumber,
        birthday,
        0,
        verifyCode,
        1
    ],

    async (insertErr) => {

                        if (insertErr) {

                            console.log(insertErr);

                            return res.render("register", {

                                errors: [{
                                    msg: "Registration failed."
                                }],
                                oldInput: req.body,
                                message: null

                            });

                        }

                        try {

                            const transporter =
                                nodemailer.createTransport({

                                    host: "smtp.gmail.com",

                                    port: 465,

                                    secure: true,

                                    auth: {

                                        user: process.env.EMAIL_USER,

                                        pass: process.env.EMAIL_PASS

                                    }

                                });

                            await transporter.sendMail({

                                from: process.env.EMAIL_USER,

                                to: email,

                                subject:
                                    "Clinic Email Verification",

                                text:

`Hello ${firstName},

Thank you for registering.

Your verification code is:

${verifyCode}

Enter this code to activate your account.`

                            });

                            console.log(
                                "Verification Code:",
                                verifyCode
                            );

                            return res.render("verifyCode", {

                                errors: [],

                                message: {

                                    type: "success",

                                    text:
                                        "Registration successful. Please check your email."

                                },

                                email

                            });

                        }
                        catch (mailErr) {

                            console.log(mailErr);

                            return res.render("register", {

                                errors: [{

                                    msg:
                                    "Account created but email could not be sent."

                                }],

                                oldInput: {},

                                message: null

                            });

                        }

                    }

                );

            }
            catch (e) {

                console.log(e);

                return res.render("register", {

                    errors: [{
                        msg: "Unexpected server error."
                    }],

                    oldInput: req.body,

                    message: null

                });

            }

        }

    );

};

// =====================================================
// VERIFY EMAIL
// =====================================================

exports.verifyCode = (req, res) => {

    const {

        email,
        code

    } = req.body;

    db.query(

        "SELECT * FROM users WHERE email=? AND verifyCode=?",

        [

            email,
            code

        ],

        (err, rows) => {

            if (err) {

                console.log(err);

                return res.render("verifyCode", {

                    errors: [{
                        msg: "Database error."
                    }],

                    message: null,

                    email

                });

            }

            if (rows.length === 0) {

                return res.render("verifyCode", {

                    errors: [{
                        msg: "Invalid verification code."
                    }],

                    message: null,

                    email

                });

            }

            db.query(

                `UPDATE users
                 SET isVerified=1,
                     verifyCode=NULL
                 WHERE email=?`,

                [

                    email

                ],

                (updateErr) => {

                    if (updateErr) {

                        console.log(updateErr);

                        return res.render("verifyCode", {

                            errors: [{
                                msg: "Verification failed."
                            }],

                            message: null,

                            email

                        });

                    }

                    return res.render("login", {

                        errors: [],

                        message: {

                            type: "success",

                            text:
                            "Email verified successfully. You may now login."

                        }

                    });

                }

            );

        }

    );

};

// =====================================================
// LOGIN
// =====================================================

exports.login = async (req, res) => {

    console.log("========== LOGIN FUNCTION REACHED ==========");

    const { email, password } = req.body;

    console.log("Email Entered:", email);

    db.query(
        "SELECT * FROM users WHERE email=?",
        [email],
        async (err, rows) => {

            if (err) {
                console.log("Database Error:", err);

                return res.render("login", {
                    errors: [{ msg: "Database error." }],
                    message: null
                });
            }

            console.log("Rows Found:", rows.length);

            if (rows.length === 0) {

                console.log("EMAIL NOT FOUND");

                return res.render("login", {
                    errors: [{ msg: "Invalid email or password." }],
                    message: null
                });

            }

            const user = rows[0];

            console.log("Database Email:", user.email);
            console.log("Role:", user.role);
            console.log("Verified:", user.isVerified);
            console.log("Active:", user.isActive);

            const match = await bcrypt.compare(password, user.password);

            console.log("Password Match:", match);

            if (user.role !== "patient") {

                console.log("WRONG ROLE");

                return res.render("login", {
                    errors: [{
                        msg: "Please use the correct login page for your account."
                    }],
                    message: null
                });

            }

            if (!user.isVerified) {

                console.log("NOT VERIFIED");

                return res.render("login", {
                    errors: [{
                        msg: "Please verify your email first."
                    }],
                    message: null
                });

            }

            if (!user.isActive) {

                console.log("ACCOUNT DISABLED");

                return res.render("login", {
                    errors: [{
                        msg: "Your account has been disabled."
                    }],
                    message: null
                });

            }

            if (!match) {

                console.log("PASSWORD INCORRECT");

                return res.render("login", {
                    errors: [{
                        msg: "Invalid email or password."
                    }],
                    message: null
                });

            }

            console.log("LOGIN SUCCESS");

            req.session.user = {
                id: user.id,
                username: user.username,
                firstName: user.firstName,
                email: user.email,
                role: user.role
            };

            res.redirect("/patient/dashboard");

        }

    );

};

// =====================================================
// DOCTOR LOGIN PAGE
// =====================================================

exports.showDoctorLogin = (req, res) => {

    res.render("doctorLogin", {

        errors: [],
        message: null

    });

};

// =====================================================
// DOCTOR LOGIN
// =====================================================

exports.doctorLogin = async (req, res) => {

    const { email, password } = req.body;

    db.query(
        "SELECT * FROM users WHERE email=?",
        [email],
        async (err, rows) => {

            if (err) {

                console.log(err);

                return res.render("doctorLogin", {

                    errors: [{ msg: "Database error." }],
                    message: null

                });

            }

            if (rows.length === 0) {

                return res.render("doctorLogin", {

                    errors: [{ msg: "Invalid email or password." }],
                    message: null

                });

            }

            const user = rows[0];

            if (user.role !== "doctor") {

                return res.render("doctorLogin", {

                    errors: [{
                        msg: "This is not a doctor account."
                    }],
                    message: null

                });

            }

            if (!user.isVerified) {

                return res.render("doctorLogin", {

                    errors: [{
                        msg: "Doctor account is not verified."
                    }],
                    message: null

                });

            }

            if (!user.isActive) {

                return res.render("doctorLogin", {

                    errors: [{
                        msg: "Doctor account has been disabled."
                    }],
                    message: null

                });

            }

            const match = await bcrypt.compare(password, user.password);

            if (!match) {

                return res.render("doctorLogin", {

                    errors: [{
                        msg: "Invalid email or password."
                    }],
                    message: null

                });

            }

            req.session.user = {

                id: user.id,
                username: user.username,
                firstName: user.firstName,
                email: user.email,
                role: user.role

            };

            res.redirect("/doctor/dashboard");

        }

    );

};

// =====================================================
// ADMIN LOGIN PAGE
// =====================================================

exports.showAdminLogin = (req, res) => {

    res.render("adminLogin", {

        errors: [],
        message: null

    });

};

// =====================================================
// ADMIN LOGIN
// =====================================================

exports.adminLogin = async (req, res) => {

    const { email, password } = req.body;

    db.query(
        "SELECT * FROM users WHERE email=? AND role='admin'",
        [email],
        async (err, rows) => {

            if (err) {

                console.log(err);

                return res.render("adminLogin", {

                    errors: [{ msg: "Database error." }],
                    message: null

                });

            }

            if (rows.length === 0) {

                return res.render("adminLogin", {

                    errors: [{ msg: "Invalid admin account." }],
                    message: null

                });

            }

            const admin = rows[0];

            const match = await bcrypt.compare(password, admin.password);

            if (!match) {

                return res.render("adminLogin", {

                    errors: [{ msg: "Incorrect password." }],
                    message: null

                });

            }

            req.session.user = {

                id: admin.id,
                username: admin.username,
                firstName: admin.firstName,
                email: admin.email,
                role: admin.role

            };

            res.redirect("/admin/dashboard");

        }

    );

};

// =====================================================
// LOGOUT
// =====================================================

exports.logout = (req, res) => {

    req.session.destroy(() => {

        res.redirect("/login");

    });

};

// =====================================================
// FORGOT PASSWORD PAGE
// =====================================================

exports.showForgotPassword = (req, res) => {

    res.render("forgotPassword", {

        errors: [],
        message: null

    });

};

// =====================================================
// SEND RESET CODE
// =====================================================

exports.forgotPassword = (req, res) => {

    const { email } = req.body;

    const resetCode = crypto.randomInt(100000, 999999).toString();

    db.query(

        "SELECT * FROM users WHERE email=?",

        [email],

        async (err, rows) => {

            if (err) {

                console.log(err);

                return res.render("forgotPassword", {

                    errors: [{ msg: "Database error." }],
                    message: null

                });

            }

            if (rows.length === 0) {

                return res.render("forgotPassword", {

                    errors: [{ msg: "Email not found." }],
                    message: null

                });

            }

            db.query(

                "UPDATE users SET resetCode=? WHERE email=?",

                [

                    resetCode,
                    email

                ],

                async () => {

                    try {

                        const transporter =
                            nodemailer.createTransport({

                                host: "smtp.gmail.com",

                                port: 465,

                                secure: true,

                                auth: {

                                    user: process.env.EMAIL_USER,

                                    pass: process.env.EMAIL_PASS

                                }

                            });

                        await transporter.sendMail({

                            from: process.env.EMAIL_USER,

                            to: email,

                            subject: "Clinic Password Reset",

                            text:
`Your password reset code is:

${resetCode}

If you did not request this, ignore this email.`

                        });

                        res.render("resetPassword", {

                            email,

                            errors: [],

                            message: {

                                type: "success",

                                text:
                                "Reset code has been sent to your email."

                            }

                        });

                    }

                    catch (mailErr) {

                        console.log(mailErr);

                        res.render("forgotPassword", {

                            errors: [{

                                msg:
                                "Unable to send reset email."

                            }],

                            message: null

                        });

                    }

                }

            );

        }

    );

};

// =====================================================
// RESET PASSWORD PAGE
// =====================================================

exports.showResetPassword = (req, res) => {

    res.render("resetPassword", {

        email: "",

        errors: [],

        message: null

    });

};

// =====================================================
// RESET PASSWORD
// =====================================================

exports.resetPassword = async (req, res) => {

    const {

        email,
        code,
        password

    } = req.body;

    db.query(

        "SELECT * FROM users WHERE email=? AND resetCode=?",

        [

            email,
            code

        ],

        async (err, rows) => {

            if (err) {

                console.log(err);

                return res.render("resetPassword", {

                    email,

                    errors: [{ msg: "Database error." }],

                    message: null

                });

            }

            if (rows.length === 0) {

                return res.render("resetPassword", {

                    email,

                    errors: [{ msg: "Invalid reset code." }],

                    message: null

                });

            }

            const hashedPassword =
                await bcrypt.hash(password, 12);

            db.query(

                `UPDATE users
                 SET password=?,
                     resetCode=NULL
                 WHERE email=?`,

                [

                    hashedPassword,
                    email

                ],

                () => {

                    res.render("login", {

                        errors: [],

                        message: {

                            type: "success",

                            text:
                            "Password changed successfully."

                        }

                    });

                }

            );

        }

    );

};

// =====================================================
// PROFILE
// =====================================================

exports.showProfile = (req, res) => {

    if (!req.session.user) {

        return res.redirect("/login");

    }

    db.query(

        `SELECT
            firstName,
            lastName,
            username,
            email,
            phoneNumber,
            birthday,
            role,
            specialization
         FROM users
         WHERE id=?`,

        [

            req.session.user.id

        ],

        (err, rows) => {

            if (err || rows.length === 0) {

                return res.send("Profile not found.");

            }

            const user = rows[0];

            if (user.role === "doctor") {

                return res.render("doctorProfile", {

                    user

                });

            }

            if (user.role === "admin") {

                return res.render("adminProfile", {

                    user

                });

            }

            res.render("patientProfile", {

                user

            });

        }

    );

};
// =====================================================
// CREATE DEFAULT ADMIN & DOCTOR (RUN ONCE)
// =====================================================

exports.createDefaultAccounts = async (req, res) => {

    try {

        const adminExists = await new Promise((resolve, reject) => {

            db.query(
                "SELECT id FROM users WHERE role='admin' LIMIT 1",
                (err, rows) => {

                    if (err) return reject(err);

                    resolve(rows.length > 0);

                }
            );

        });

        if (!adminExists) {

            const adminPassword =
                await bcrypt.hash("Admin@123", 12);

            await new Promise((resolve, reject) => {

                db.query(

                    `INSERT INTO users
                    (
                        firstName,
                        lastName,
                        username,
                        email,
                        password,
                        phoneNumber,
                        birthday,
                        role,
                        isVerified,
                        isActive
                    )

                    VALUES
                    (?,?,?,?,?,?,?,?,?,?)`,

                    [

                        "System",
                        "Administrator",
                        "admin",
                        "admin@clinic.com",
                        adminPassword,
                        "09123456789",
                        "1990-01-01",
                        "admin",
                        1,
                        1

                    ],

                    (err) => {

                        if (err) return reject(err);

                        resolve();

                    }

                );

            });

        }

        const doctorExists = await new Promise((resolve, reject) => {

            db.query(
                "SELECT id FROM users WHERE role='doctor' LIMIT 1",
                (err, rows) => {

                    if (err) return reject(err);

                    resolve(rows.length > 0);

                }
            );

        });

        if (!doctorExists) {

            const doctorPassword =
                await bcrypt.hash("Doctor@123", 12);

            await new Promise((resolve, reject) => {

                db.query(

                    `INSERT INTO users
                    (
                        firstName,
                        lastName,
                        username,
                        email,
                        password,
                        phoneNumber,
                        birthday,
                        role,
                        specialization,
                        isVerified,
                        isActive
                    )

                    VALUES
                    (?,?,?,?,?,?,?,?,?,?,?)`,

                    [

                        "Juan",
                        "Dela Cruz",
                        "doctor",
                        "doctor@clinic.com",
                        doctorPassword,
                        "09111111111",
                        "1992-05-10",
                        "doctor",
                        "General Physician",
                        1,
                        1

                    ],

                    (err) => {

                        if (err) return reject(err);

                        resolve();

                    }

                );

            });

        }

        res.send("Default Admin and Doctor are ready.");

    }

    catch (err) {

        console.log(err);

        res.status(500).send("Failed to create default accounts.");

    }

};