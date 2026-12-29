import { google } from "googleapis";
type ServiceAccount = {
  client_email?: string;
  private_key?: string;
  project_id?: string;
};
export function createPlayAuth(credentials: ServiceAccount) {
  return new google.auth.GoogleAuth({
    credentials,
    scopes: ["https://www.googleapis.com/auth/androidpublisher"],
  });
}
export function createPlayClient(credentials: ServiceAccount) {
  return google.androidpublisher({
    version: "v3",
    auth: createPlayAuth(credentials),
  });
}
