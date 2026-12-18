const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  registerValidator,
  loginValidator,
  forgotPasswordValidator,
  resetPasswordValidator,
  changePasswordValidator,
  updateProfileValidator,
} = require('../validators/authValidator');

router.post('/register', registerValidator, validate, authController.register);
router.post('/login', loginValidator, validate, authController.login);
router.post('/logout', protect, authController.logout);
router.post('/forgot-password', forgotPasswordValidator, validate, authController.forgotPassword);
router.get('/verify-reset-token', authController.verifyResetToken);
router.get('/verify-reset-token/:token', authController.verifyResetToken);
router.post('/reset-password', resetPasswordValidator, validate, authController.resetPassword);
router.get('/verify-admin-invite/:token', authController.verifyAdminInvite);
router.post('/accept-admin-invite', protect, authController.acceptAdminInvite);

router.get('/me', protect, authController.getMe);
router.put('/profile', protect, updateProfileValidator, validate, authController.updateProfile);
router.put('/change-password', protect, changePasswordValidator, validate, authController.changePassword);

module.exports = router;
