// MVC Model: authentication form contracts, independent of UI and transport.
export type AuthMode = "login" | "register" | "forgot";

export interface AuthFields {
  name: string;
  email: string;
  password: string;
}

export const emptyAuthFields: AuthFields = {
  name: "",
  email: "paljyotiprakash17@gmail.com",
  password: "Jyoti@123",
};
