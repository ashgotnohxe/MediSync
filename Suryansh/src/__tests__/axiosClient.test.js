describe("Hosted API recovery", () => {
  let client;
  let axios;
  const previousProduction = process.env.PROD;

  beforeEach(() => {
    jest.resetModules();
    jest.useFakeTimers();
    process.env.PROD = "true";
    axios = require("axios").default;
    client = require("../api/axiosClient").default;
    localStorage.clear();
  });

  afterEach(() => {
    jest.useRealTimers();
    if (previousProduction === undefined) {
      delete process.env.PROD;
    } else {
      process.env.PROD = previousProduction;
    }
  });

  function failRequest(config, status) {
    const response = { status, data: { message: "API starting" }, config };
    throw new axios.AxiosError("API starting", "ERR_BAD_RESPONSE", config, null, response);
  }

  test("waits longer in production and retries reads while the server starts", async () => {
    const adapter = jest.fn(async (config) => {
      if (adapter.mock.calls.length < 3) failRequest(config, 502);
      return { status: 200, data: [{ id: 1 }], config };
    });
    client.defaults.adapter = adapter;
    expect(client.defaults.timeout).toBe(90000);

    const result = expect(client.get("/beds")).resolves.toMatchObject({
      data: [{ id: 1 }],
    });
    await jest.runAllTimersAsync();
    await result;
    expect(adapter).toHaveBeenCalledTimes(3);
  });

  test("stops retrying after three failed read attempts", async () => {
    const adapter = jest.fn(async (config) => failRequest(config, 503));
    client.defaults.adapter = adapter;

    const result = expect(client.get("/beds")).rejects.toThrow("API starting");
    await jest.runAllTimersAsync();
    await result;
    expect(adapter).toHaveBeenCalledTimes(3);
  });

  test.each(["post", "patch", "delete"])("does not repeat a failed %s write", async (method) => {
    const adapter = jest.fn(async (config) => failRequest(config, 502));
    client.defaults.adapter = adapter;

    await expect(client.request({ method, url: "/patients/1" })).rejects.toThrow("API starting");
    expect(adapter).toHaveBeenCalledTimes(1);
  });

  test("clears expired credentials and does not retry authentication failures", async () => {
    localStorage.setItem("mp_token", "expired-demo-token");
    localStorage.setItem("mp_user", "{}");
    const adapter = jest.fn(async (config) => failRequest(config, 401));
    client.defaults.adapter = adapter;

    await expect(client.get("/patients")).rejects.toThrow("API starting");
    expect(adapter).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem("mp_token")).toBeNull();
    expect(localStorage.getItem("mp_user")).toBeNull();
  });

  test("keeps the shorter development timeout and leaves development retries to the page", async () => {
    jest.resetModules();
    delete process.env.PROD;
    axios = require("axios").default;
    client = require("../api/axiosClient").default;
    const adapter = jest.fn(async (config) => failRequest(config, 502));
    client.defaults.adapter = adapter;

    expect(client.defaults.timeout).toBe(10000);
    await expect(client.get("/beds")).rejects.toThrow("API starting");
    expect(adapter).toHaveBeenCalledTimes(1);
  });
});
