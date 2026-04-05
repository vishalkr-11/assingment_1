const { DEFAULT_PAGE, DEFAULT_LIMIT, MAX_LIMIT } = require("../config/config");

const getPaginationParams = (query) => {
  let page = parseInt(query.page, 10) || DEFAULT_PAGE;
  let limit = parseInt(query.limit, 10) || DEFAULT_LIMIT;

  page = Math.max(1, page);
  limit = Math.min(Math.max(1, limit), MAX_LIMIT);

  return { page, limit, skip: (page - 1) * limit };
};

module.exports = { getPaginationParams };
