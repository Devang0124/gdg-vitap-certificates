export interface SessionUser {
  email: string;
  name: string;
  picture: string;
}

export interface AttendeeRecord {
  name: string;
  email: string;
  certificateId: string;
  workshop: string;
  date: string;
  chapter: string;
  attended: boolean;
}

export interface PublicCertificateRecord {
  certificateId: string;
  name: string;
  workshop: string;
  date: string;
  chapter: string;
}
