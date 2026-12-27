export interface LoginCredentials {
  identifier: string
  password: string
  rememberMe: boolean
}

export async function login(_credentials: LoginCredentials): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 900))
  void _credentials
}
