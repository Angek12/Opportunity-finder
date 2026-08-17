import nodemailer from 'nodemailer';
import { env } from '../config/env';
import { logger } from '../config/logger';

const transporter =
  env.SMTP_HOST && env.SMTP_USER
    ? nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT ?? 587,
        secure: env.SMTP_PORT === 465,
        auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
      })
    : null;

interface SendMailInput {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendMail({ to, subject, html, text }: SendMailInput): Promise<void> {
  if (!transporter) {
    logger.info(`[mailer:dev-mode] Skipped sending email to ${to} — subject: "${subject}"`);
    return;
  }
  try {
    await transporter.sendMail({ from: env.MAIL_FROM, to, subject, html, text });
  } catch (err) {
    logger.error('Failed to send email', err);
  }
}

export function verificationEmailTemplate(name: string, link: string): string {
  return `<p>Hi ${name},</p>
  <p>Welcome to Student Opportunity Finder! Please verify your email by clicking the link below:</p>
  <p><a href="${link}">Verify my email</a></p>
  <p>This link expires in 24 hours.</p>`;
}

export function passwordResetEmailTemplate(name: string, link: string): string {
  return `<p>Hi ${name},</p>
  <p>We received a request to reset your password. Click the link below to set a new one:</p>
  <p><a href="${link}">Reset my password</a></p>
  <p>If you didn't request this, you can safely ignore this email. This link expires in 1 hour.</p>`;
}

export function deadlineReminderTemplate(name: string, opportunityTitle: string, deadline: string): string {
  return `<p>Hi ${name},</p>
  <p>This is a reminder that <strong>${opportunityTitle}</strong> closes on <strong>${deadline}</strong>. Don't miss it!</p>`;
}

export function statusChangeTemplate(name: string, opportunityTitle: string, status: string): string {
  return `<p>Hi ${name},</p>
  <p>Your application status for <strong>${opportunityTitle}</strong> has been updated to <strong>${status}</strong>.</p>`;
}

export function newMatchTemplate(name: string, opportunityTitle: string, score: number): string {
  return `<p>Hi ${name},</p>
  <p>We found a new opportunity that matches your profile: <strong>${opportunityTitle}</strong> (${score}% match). Log in to view details.</p>`;
}
