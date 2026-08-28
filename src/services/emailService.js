const nodemailer = require('nodemailer');
const { logger } = require('../../config/database');

class EmailService {
  constructor() {
    this.transporter = null;
    this.initialize();
  }

  initialize() {
    if (process.env.SMTP_HOST) {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });
      logger.info('Email service initialized');
    } else {
      logger.warn('Email service not configured');
    }
  }

  async sendEmail(to, subject, html, text = '') {
    if (!this.transporter) {
      logger.warn('Email service not configured, skipping send');
      return false;
    }

    try {
      const info = await this.transporter.sendMail({
        from: `"Auth System" <${process.env.SMTP_USER}>`,
        to,
        subject,
        text: text || this.stripHtml(html),
        html
      });

      logger.info(`Email sent to ${to}: ${info.messageId}`);
      return true;
    } catch (error) {
      logger.error(`Error sending email: ${error.message}`);
      return false;
    }
  }

  // Enviar email de verificación
  async sendVerificationEmail(email, name, token) {
    const verificationUrl = `${process.env.CLIENT_URL}/verify-email?token=${token}`;
    
    const html = `
      <h1>Verifica tu email</h1>
      <p>Hola ${name || 'Usuario'},</p>
      <p>Por favor haz clic en el siguiente enlace para verificar tu cuenta:</p>
      <a href="${verificationUrl}">${verificationUrl}</a>
      <p>Este enlace expirará en 24 horas.</p>
      <p>Si no solicitaste esta verificación, ignora este mensaje.</p>
    `;

    return await this.sendEmail(
      email,
      'Verifica tu cuenta - Auth System',
      html
    );
  }

  // Enviar email de recuperación de contraseña
  async sendPasswordResetEmail(email, name, token) {
    const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${token}`;
    
    const html = `
      <h1>Recuperación de contraseña</h1>
      <p>Hola ${name || 'Usuario'},</p>
      <p>Hemos recibido una solicitud para restablecer tu contraseña.</p>
      <p>Haz clic en el siguiente enlace para crear una nueva contraseña:</p>
      <a href="${resetUrl}">${resetUrl}</a>
      <p>Este enlace expirará en 1 hora.</p>
      <p>Si no solicitaste esto, ignora este mensaje y tu contraseña permanecerá igual.</p>
    `;

    return await this.sendEmail(
      email,
      'Recuperación de contraseña - Auth System',
      html
    );
  }

  // Enviar notificación de nuevo inicio de sesión
  async sendNewLoginNotification(email, name, ip, device, location) {
    const html = `
      <h1>Nuevo inicio de sesión detectado</h1>
      <p>Hola ${name || 'Usuario'},</p>
      <p>Se ha detectado un nuevo inicio de sesión en tu cuenta:</p>
      <ul>
        <li><strong>IP:</strong> ${ip || 'Desconocida'}</li>
        <li><strong>Dispositivo:</strong> ${device || 'Desconocido'}</li>
        <li><strong>Ubicación:</strong> ${location || 'Desconocida'}</li>
        <li><strong>Fecha:</strong> ${new Date().toLocaleString()}</li>
      </ul>
      <p>Si no fuiste tú, por favor cambia tu contraseña inmediatamente.</p>
    `;

    return await this.sendEmail(
      email,
      'Nuevo inicio de sesión - Auth System',
      html
    );
  }

  // Función auxiliar para limpiar HTML
  stripHtml(html) {
    return html.replace(/<[^>]*>/g, '');
  }
}

module.exports = new EmailService();