import { createServerFn } from "@tanstack/react-start";
import { origin } from "../core.server";
export const getOrigin = createServerFn({ method: "GET" }).handler(async () => origin());
