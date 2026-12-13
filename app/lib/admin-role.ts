// Existing database policy administrator. Never authorize from user-editable metadata.
export const ADMIN_USER_ID = 'e11e2f68-87bf-43c8-8384-317d78c3c9d7';
export function isAdministrator(id: string | undefined) {
  return id === ADMIN_USER_ID;
}
