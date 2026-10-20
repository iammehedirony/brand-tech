export function publicUser(user) {
  const { passwordHash: _passwordHash, tokenVersion: _tokenVersion, ...safeUser } = user
  return safeUser
}

export function publicAddress(address) {
  return address
}
