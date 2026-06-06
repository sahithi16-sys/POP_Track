export function success(res, data, message, status = 200) {
  const body = { success: true };
  if (message !== undefined) body.message = message;
  if (data !== undefined) body.data = data;
  return res.status(status).json(body);
}

export function error(res, code, message, status = 400, details) {
  const err = { code, message };
  if (details !== undefined) err.details = details;
  return res.status(status).json({
    success: false,
    error: err,
  });
}

export function paginated(res, data, pagination, status = 200) {
  return res.status(status).json({
    success: true,
    data,
    pagination,
  });
}
