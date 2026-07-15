const express = require('express');
const router = express.Router();
router.get("/test-route", (req, res) => {
    res.send("Auth Routes Working!");
});
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const patientController = require('../controllers/patientController');
const doctorController = require('../controllers/doctorController');
const adminController = require('../controllers/adminController');

// =========================
// ADMIN
// =========================

router.get('/admin/dashboard', adminController.getDashboard);

router.get('/admin/doctors', adminController.viewDoctors);

router.post('/admin/doctors/add', adminController.addDoctor);

router.get('/admin/patients', adminController.viewPatients);
router.get("/admin/appointments", adminController.viewAppointments);
router.get("/admin/records", adminController.viewMedicalRecords);

// DOCTOR
router.get('/doctor/dashboard', doctorController.getDashboard);
router.post('/doctor/appointment/approve', doctorController.approveAppointment);
router.post('/doctor/appointment/decline', doctorController.declineAppointment);
router.post('/doctor/record/add', doctorController.addMedicalRecord);
router.get('/doctor/profile', doctorController.getProfile);
router.post('/doctor/profile', doctorController.updateProfile);
router.get('/doctor/records', doctorController.getMedicalRecords);
router.get('/doctor/schedule', doctorController.getSchedule);
router.get('/doctor/prescriptions', doctorController.getPrescriptions);

// PATIENT
router.get('/patient/dashboard', patientController.getDashboard);
router.get('/patient/records', patientController.getRecords);
router.get('/patient/appointment',patientController.showAppointmentForm);
router.post('/patient/appointment', patientController.bookAppointment);
router.get('/patient/record/pdf/:recordId', doctorController.exportMedicalRecordPDF);
// NEW PROFILE ROUTES
router.get('/patient/profile', patientController.getProfile);
router.post('/patient/profile', patientController.updateProfile);

router.get('/register', authController.showRegister);

// DOCTOR AUTH
router.get('/doctor/login', (req, res) => {
  res.render('doctorLogin', {
    errors: [],
    message: null
  });
});

router.post('/doctor/login', authController.doctorLogin);

// =========================
// ADMIN AUTH
// =========================

router.get(
    "/admin/login",
    authController.showAdminLogin
);

router.post(
    "/admin/login",
    authController.adminLogin
);

// AUTH
router.post(
  '/register',
  [
    body('firstName')
      .trim()
      .notEmpty().withMessage('First name is required.')
      .matches(/^[A-Za-z\s'-]+$/)
      .withMessage('First name may only contain letters.')
      .isLength({ min: 2, max: 50 })
      .withMessage('First name must be between 2 and 50 characters.'),

    body('lastName')
      .trim()
      .notEmpty().withMessage('Last name is required.')
      .matches(/^[A-Za-z\s'-]+$/)
      .withMessage('Last name may only contain letters.')
      .isLength({ min: 2, max: 50 })
      .withMessage('Last name must be between 2 and 50 characters.'),

    body('username')
      .trim()
      .notEmpty().withMessage('Username is required.')
      .matches(/^[A-Za-z0-9_]{4,30}$/)
      .withMessage('Username must be 4-30 characters and contain only letters, numbers, and underscores.'),

    body('email')
      .trim()
      .isEmail()
      .withMessage('Please enter a valid email address.'),
      

    body('phoneNumber')
      .trim()
      .matches(/^09\d{9}$/)
      .withMessage('Please enter a valid Philippine mobile number (09XXXXXXXXX).'),

    body('birthday')
      .notEmpty()
      .withMessage('Birthday is required.'),

    body('password')
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#!^()_\-+=]).{8,}$/)
      .withMessage(
        'Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character.'
      ),

    body('confirmPassword')
      .custom((value, { req }) => {
        if (value !== req.body.password) {
          throw new Error('Passwords do not match.');
        }
        return true;
      })
  ],
  authController.register
);

router.get('/login', authController.showLogin);
router.post('/login', authController.login);
router.post('/verify-code', authController.verifyCode);
router.post('/logout', authController.logout);
router.get("/setup/default-users", authController.createDefaultAccounts);

module.exports = router;
