export type JWTPayload = {
  id: string;
  email: string;
  name: string;
};

export interface ApiResponse {
  success: boolean;
  message: string;
  data?: any;
  token?: any;
}
