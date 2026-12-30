export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

// TokenService возвращает ещё expiresIn, а в контракте API его нет
export const toTokenPair = ({
  accessToken,
  refreshToken,
}: TokenPair): TokenPair => ({ accessToken, refreshToken });
