export function getApiErrorMessage(error, fallback = 'Request failed.') {
  return error?.apiError?.message || error?.message || fallback
}

export function getApiFieldErrors(error) {
  const details = error?.apiError?.details
  if (!details || typeof details !== 'object' || Array.isArray(details)) {
    return {}
  }

  return Object.fromEntries(
    Object.entries(details).filter(([, value]) => typeof value === 'string'),
  )
}
