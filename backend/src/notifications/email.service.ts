import { Injectable, BadRequestException } from '@nestjs/common';
import * as sgMail from '@sendgrid/mail';

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

@Injectable()
export class EmailService {
  private apiKey: string;
  private fromEmail: string;
  private initialized = false;

  constructor() {
    this.apiKey = process.env.SENDGRID_API_KEY;
    this.fromEmail = process.env.SENDGRID_FROM_EMAIL || 'noreply@suqly.com';
  }

  private ensureInitialized(): boolean {
    if (!this.apiKey || !this.apiKey.startsWith('SG')) {
      return false;
    }

    if (!this.initialized) {
      try {
        sgMail.setApiKey(this.apiKey);
        this.initialized = true;
      } catch (error) {
        console.warn('[Email] Failed to initialize SendGrid:', error.message);
        return false;
      }
    }

    return true;
  }

  async sendVerification(email: string, displayName: string, link: string): Promise<void> {
    if (!this.ensureInitialized()) {
      console.log(`[EMAIL] Verification email queued for ${email} (SendGrid not configured)`);
      return;
    }

    try {
      await sgMail.send({
        to: email,
        from: this.fromEmail,
        subject: 'Verify your Suqly email',
        html: `<p>Hi ${escapeHtml(displayName || 'there')},</p><p>Confirm your email to finish creating your Suqly account.</p><p><a href="${link}">Verify my email</a></p><p>This link expires in 24 hours. If you did not sign up, you can ignore this email.</p>`,
      });
    } catch (error) {
      console.error('SendGrid error:', error);
    }
  }

  async sendPasswordReset(email: string, displayName: string, link: string): Promise<void> {
    if (!this.ensureInitialized()) {
      console.log(`[EMAIL] Password reset email queued for ${email} (SendGrid not configured)`);
      return;
    }
    try {
      await sgMail.send({
        to: email,
        from: this.fromEmail,
        subject: 'Reset your Suqly password',
        html: `<p>Hi ${escapeHtml(displayName || 'there')},</p><p>Someone asked to reset the password for your Suqly account.</p><p><a href="${link}">Choose a new password</a></p><p>This link works once and expires in 1 hour. If you did not ask for this, ignore this email; your password stays the same.</p>`,
      });
    } catch (error) {
      console.error('SendGrid error:', error);
    }
  }

  async sendWelcome(email: string, displayName: string): Promise<void> {
    if (!this.ensureInitialized()) {
      console.log(`[EMAIL] Welcome email to ${email}`);
      return;
    }

    try {
      await sgMail.send({
        to: email,
        from: this.fromEmail,
        subject: 'Welcome to Suqly Marketplace',
        html: `<p>Welcome ${displayName}!</p><p>Start listing or browsing local items now.</p>`,
      });
    } catch (error) {
      console.error('SendGrid error:', error);
    }
  }

  async sendListingPublished(email: string, listingTitle: string, listingUrl: string): Promise<void> {
    if (!this.ensureInitialized()) {
      console.log(`[EMAIL] Listing published to ${email}: ${listingTitle}`);
      return;
    }

    try {
      await sgMail.send({
        to: email,
        from: this.fromEmail,
        subject: `Your listing "${listingTitle}" is now live`,
        html: `<p>Your listing is now visible to buyers.</p><p><a href="${listingUrl}">View listing</a></p>`,
      });
    } catch (error) {
      console.error('SendGrid error:', error);
    }
  }

  async sendMessageNotification(email: string, senderName: string, messagePreview: string): Promise<void> {
    if (!this.ensureInitialized()) {
      console.log(`[EMAIL] Message from ${senderName} to ${email}`);
      return;
    }

    try {
      await sgMail.send({
        to: email,
        from: this.fromEmail,
        subject: `New message from ${senderName}`,
        html: `<p><strong>${senderName}</strong> sent you a message:</p><p>"${messagePreview}"</p>`,
      });
    } catch (error) {
      console.error('SendGrid error:', error);
    }
  }

  async sendModerationAlert(email: string, listingTitle: string, reason: string): Promise<void> {
    if (!this.ensureInitialized()) {
      console.log(`[EMAIL] Moderation alert to ${email}: ${reason}`);
      return;
    }

    try {
      await sgMail.send({
        to: email,
        from: this.fromEmail,
        subject: `Your listing "${listingTitle}" needs review`,
        html: `<p>Your listing was flagged for: <strong>${reason}</strong></p><p>Our team will review it shortly.</p>`,
      });
    } catch (error) {
      console.error('SendGrid error:', error);
    }
  }

  async sendSavedSearchAlert(email: string, searchName: string, newListingCount: number, preview: any[]): Promise<void> {
    if (!this.ensureInitialized()) {
      console.log(`[EMAIL] Saved search alert to ${email}: ${newListingCount} new listings for "${searchName}"`);
      return;
    }

    try {
      const previewHtml = preview
        .slice(0, 5)
        .map(
          (listing) =>
            `<div style="margin-bottom: 16px; padding: 12px; border: 1px solid #ddd; border-radius: 4px;">
              <strong>${listing.title}</strong>
              <p>Price: ${listing.price} AED</p>
              <p>${listing.emirate}, ${listing.city}</p>
            </div>`,
        )
        .join('');

      const subject = `${newListingCount} new listings match "${searchName}"`;
      const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>New Listings Match Your Search</h2>
          <p>Hi,</p>
          <p>We found <strong>${newListingCount} new listings</strong> that match your saved search "<strong>${searchName}</strong>".</p>
          <h3>Preview:</h3>
          ${previewHtml}
          <p><a href="https://suqly.com/listings" style="background-color: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; display: inline-block;">View All Results</a></p>
          <p style="color: #666; font-size: 12px; margin-top: 20px;">You received this email because you enabled alerts for this saved search. <a href="https://suqly.com/account/saved-searches" style="color: #4CAF50;">Manage your searches</a></p>
        </div>
      `;

      await sgMail.send({
        to: email,
        from: this.fromEmail,
        subject,
        html,
      });
    } catch (error) {
      console.error('SendGrid error:', error);
    }
  }
}
