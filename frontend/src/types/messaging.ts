export type ContactMethod = 'whatsapp';

export interface ContactLink {
  url: string;
  message: string;
  method: ContactMethod;
}

export interface ContactMethods {
  whatsappEnabled: boolean;
  whatsappLink?: string;
  maskedPhone?: string;
}

export interface ContactInfo {
  phoneNumber?: string;
  whatsappEnabled?: boolean;
}
