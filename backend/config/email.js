const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});

const sendVerificationEmail = async (email, otp) => {
    await transporter.sendMail({
        from: `"SAHA YATRA" <${process.env.SMTP_FROM}>`,
        to: email,
        subject: "SAHA YATRA - College Email Verification",
        text: `Your SAHA YATRA verification OTP is ${otp}. It expires in 10 minutes.`,
        html: `
            <div style="font-family: Arial, sans-serif; padding: 20px;">
                <h2>SAHA YATRA Email Verification</h2>
                <p>Thank you for registering with SAHA YATRA.</p>
                <p>Your college email verification OTP is:</p>
                <h1 style="letter-spacing: 8px;">${otp}</h1>
                <p>This OTP expires in <b>10 minutes</b>.</p>
                <p>Please do not share this OTP with anyone.</p>
                <br />
                <p>Regards,<br />SAHA YATRA Team</p>
            </div>
        `
    });
};

module.exports = {
    sendVerificationEmail
};