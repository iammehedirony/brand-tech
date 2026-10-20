export function getHealth(_request, response) {
  response.status(200).json({
    success: true,
    status: 'ok',
    service: 'brandtech-server',
    timestamp: new Date().toISOString(),
  })
}
