const crypto = require("crypto");
const jwt = require("jsonwebtoken");
// const nodemailer = require('nodemailer');
const User = require("../models/User");
const Wishlist = require("../models/Wishlist");
const AdminInvitation = require("../models/AdminInvitation");
const env = require("../config/env");
const { AppError } = require("../middleware/errorHandler");
const { sendSuccess } = require("../utils/apiResponse");

const signToken = (userId) =>
  jwt.sign({ id: userId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  avatarUrl: user.avatarUrl,
  preferences: user.preferences,
  isActive: user.isActive,
  createdAt: user.createdAt,
});

const register = async (req, res, next) => {
  try {
    const { name, email, password, language, currency } = req.body;
    const existing = await User.findOne({ email });
    if (existing) {
      return next(
        new AppError("An account with this email already exists.", 409),
      );
    }

    const passwordHash = await User.hashPassword(password);
    const user = await User.create({
      name,
      email,
      passwordHash,
      role: "USER",
      preferences: {
        language: language || "en",
        currency: currency || "INR",
      },
    });

    await Wishlist.create({
      userId: user._id,
      name: "My Wishlist",
      isDefault: true,
      items: [],
    });

    const token = signToken(user._id);
    return sendSuccess(
      res,
      { token, user: sanitizeUser(user) },
      "Registration successful",
      201,
    );
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select("+passwordHash");

    if (!user || !(await user.comparePassword(password))) {
      return next(new AppError("Invalid email or password.", 401));
    }
    if (!user.isActive) {
      return next(new AppError("This account has been deactivated.", 403));
    }

    user.lastLoginAt = new Date();
    await user.save({ validateBeforeSave: false });

    const token = signToken(user._id);
    return sendSuccess(
      res,
      { token, user: sanitizeUser(user) },
      "Login successful",
    );
  } catch (error) {
    next(error);
  }
};

const logout = async (_req, res) => {
  return sendSuccess(res, null, "Logged out successfully");
};

const getMe = async (req, res) => {
  return sendSuccess(res, { user: sanitizeUser(req.user) }, "Profile fetched");
};

const updateProfile = async (req, res, next) => {
  try {
    const { name, avatarUrl, preferences } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) {
      return next(new AppError("User not found", 404));
    }

    if (name !== undefined) user.name = name;
    if (avatarUrl !== undefined) user.avatarUrl = avatarUrl;
    if (preferences && typeof preferences === "object") {
      user.preferences = {
        ...user.preferences.toObject(),
        ...preferences,
      };
    }

    await user.save();
    return sendSuccess(
      res,
      { user: sanitizeUser(user) },
      "Profile updated successfully",
    );
  } catch (error) {
    next(error);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select("+passwordHash");
    if (!user || !(await user.comparePassword(currentPassword))) {
      return next(new AppError("Current password is incorrect.", 400));
    }

    user.passwordHash = await User.hashPassword(newPassword);
    await user.save();

    return sendSuccess(res, null, "Password updated successfully");
  } catch (error) {
    next(error);
  }
};

const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return sendSuccess(
        res,
        { resetRequested: true },
        "If an account exists with this email, a password reset link has been sent.",
      );
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const hashedToken = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${env.clientUrl}/forgot-password?token=${rawToken}`;

    const brevoApiKey = process.env.BREVO_API_KEY;
    const senderEmail =
      process.env.BREVO_SENDER_EMAIL || process.env.EMAIL_USER;

    if (!brevoApiKey || !senderEmail) {
      return next(new AppError("Email service is not configured.", 500));
    }

    const safeName = String(user.name || "User")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: #0f172a; margin-bottom: 8px;">PriceTrack</h2>
        <p style="color: #334155;">Hello ${safeName},</p>
        <p style="color: #334155;">We received a request to reset your PriceTrack account password. Click the button below to set a new password. This link expires in <strong>15 minutes</strong>.</p>
        <p style="margin: 24px 0;">
          <a href="${resetUrl}" style="background-color: #059669; color: #ffffff; padding: 12px 20px; text-decoration: none; border-radius: 6px; font-weight: bold;">Reset Password</a>
        </p>
        <p style="color: #64748b; font-size: 13px;">If the button does not work, copy and paste this URL into your browser:</p>
        <p style="color: #0f172a; font-size: 12px; word-break: break-all;">${resetUrl}</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="color: #64748b; font-size: 12px;">If you did not request this password reset, you can safely ignore this email.</p>
      </div>
    `;

    const brevoResponse = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        accept: "application/json",
        "api-key": brevoApiKey,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sender: {
          name: "PriceTrack",
          email: senderEmail,
        },
        to: [
          {
            email: user.email,
            name: user.name,
          },
        ],
        subject: "PriceTrack Password Reset Request",
        htmlContent: emailHtml,
      }),
    });

    if (!brevoResponse.ok) {
      const errorDetails = await brevoResponse.text();
      console.error(
        "Brevo email delivery failed:",
        brevoResponse.status,
        errorDetails,
      );
      throw new AppError(
        "Unable to send password reset email. Please try again later.",
        502,
      );
    }

    return sendSuccess(
      res,
      { resetRequested: true, emailSent: true },
      "If an account exists with this email, a password reset link has been sent.",
    );
  } catch (error) {
    next(error);
  }
};

const verifyResetToken = async (req, res, next) => {
  try {
    const token = req.params.token || req.query.token || "";
    if (!token) {
      return next(new AppError("Reset token is required.", 400));
    }
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    });
    if (!user) {
      return next(
        new AppError("Invalid or expired password reset token.", 400),
      );
    }
    return sendSuccess(res, { valid: true }, "Reset token is valid.");
  } catch (error) {
    next(error);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
      return next(
        new AppError("Invalid or expired password reset token.", 400),
      );
    }

    user.passwordHash = await User.hashPassword(password);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    return sendSuccess(
      res,
      null,
      "Password has been reset successfully. You can now log in.",
    );
  } catch (error) {
    next(error);
  }
};

const verifyAdminInvite = async (req, res, next) => {
  try {
    const rawToken = req.params.token || "";
    if (!rawToken)
      return next(new AppError("Invitation token is required.", 400));
    const tokenHash = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");

    const invitation = await AdminInvitation.findOne({ tokenHash }).lean();
    if (!invitation) {
      return next(new AppError("Invalid admin invitation token.", 404));
    }
    if (invitation.status !== "pending") {
      return next(
        new AppError(`This invitation is ${invitation.status}.`, 400),
      );
    }
    if (new Date(invitation.expiresAt) <= new Date()) {
      await AdminInvitation.findByIdAndUpdate(invitation._id, {
        status: "expired",
      });
      return next(new AppError("This admin invitation has expired.", 400));
    }

    return sendSuccess(
      res,
      { email: invitation.email, expiresAt: invitation.expiresAt },
      "Invitation is valid",
    );
  } catch (error) {
    next(error);
  }
};

const acceptAdminInvite = async (req, res, next) => {
  try {
    const { token } = req.body;
    if (!token) return next(new AppError("Invitation token is required.", 400));
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    const invitation = await AdminInvitation.findOne({ tokenHash });
    if (!invitation || invitation.status !== "pending") {
      return next(
        new AppError("Invalid or already used admin invitation.", 400),
      );
    }
    if (new Date(invitation.expiresAt) <= new Date()) {
      invitation.status = "expired";
      await invitation.save();
      return next(new AppError("This admin invitation has expired.", 400));
    }
    if (req.user.email.toLowerCase() !== invitation.email.toLowerCase()) {
      return next(
        new AppError(
          "This invitation was sent to a different email address.",
          403,
        ),
      );
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { role: "ADMIN" },
      { new: true },
    ).select("-passwordHash");

    invitation.status = "accepted";
    invitation.acceptedAt = new Date();
    await invitation.save();

    return sendSuccess(
      res,
      { user: sanitizeUser(user) },
      "You are now a PriceTrack Admin.",
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  logout,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  verifyResetToken,
  resetPassword,
  verifyAdminInvite,
  acceptAdminInvite,
};
