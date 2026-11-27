import { Request, Response } from 'express';

export interface HttpSession {
  id: string;
  createdAt: number;
  lastAccessedTime: number;
  attributes: Map<string, any>;
  getAttribute(name: string): any;
  setAttribute(name: string, value: any): void;
  removeAttribute(name: string): void;
  invalidate(): void;
}

export class DefaultHttpSession implements HttpSession {
  id: string;
  createdAt: number;
  lastAccessedTime: number;
  attributes: Map<string, any> = new Map();

  constructor(id: string) {
    this.id = id;
    this.createdAt = Date.now();
    this.lastAccessedTime = Date.now();
  }

  getAttribute(name: string): any {
    this.lastAccessedTime = Date.now();
    return this.attributes.get(name);
  }

  setAttribute(name: string, value: any): void {
    this.lastAccessedTime = Date.now();
    this.attributes.set(name, value);
  }

  removeAttribute(name: string): void {
    this.lastAccessedTime = Date.now();
    this.attributes.delete(name);
  }

  invalidate(): void {
    this.attributes.clear();
  }
}

// Global active sessions map
export const sessionRegistry = new Map<string, HttpSession>();

export class HttpServletRequest {
  private rawReq: Request;
  private session: HttpSession;

  constructor(req: Request, session: HttpSession) {
    this.rawReq = req;
    this.session = session;
  }

  getMethod(): string {
    return this.rawReq.method;
  }

  getRequestURI(): string {
    return this.rawReq.originalUrl || this.rawReq.url;
  }

  getParameter(name: string): string | undefined {
    const val = this.rawReq.query[name];
    if (Array.isArray(val)) return String(val[0]);
    return val !== undefined ? String(val) : undefined;
  }

  getParameterMap(): Record<string, any> {
    return this.rawReq.query;
  }

  getHeader(name: string): string | undefined {
    const val = this.rawReq.headers[name.toLowerCase()];
    if (Array.isArray(val)) return val[0];
    return val;
  }

  getBody<T = any>(): T {
    return this.rawReq.body;
  }

  getSession(): HttpSession {
    return this.session;
  }

  getRaw(): Request {
    return this.rawReq;
  }
}

export class HttpServletResponse {
  private rawRes: Response;

  constructor(res: Response) {
    this.rawRes = res;
  }

  setStatus(sc: number): this {
    this.rawRes.status(sc);
    return this;
  }

  setHeader(name: string, value: string): this {
    if (!this.rawRes.headersSent) {
      this.rawRes.setHeader(name, value);
    }
    return this;
  }

  sendJson(data: any): void {
    this.rawRes.setHeader('Content-Type', 'application/json');
    this.rawRes.json(data);
  }

  sendError(sc: number, msg: string): void {
    this.rawRes.status(sc).json({ error: msg, status: sc });
  }

  getRaw(): Response {
    return this.rawRes;
  }
}

export abstract class HttpServlet {
  async service(req: HttpServletRequest, res: HttpServletResponse): Promise<void> {
    const method = req.getMethod().toUpperCase();
    try {
      switch (method) {
        case 'GET':
          await this.doGet(req, res);
          break;
        case 'POST':
          await this.doPost(req, res);
          break;
        case 'PUT':
          await this.doPut(req, res);
          break;
        case 'DELETE':
          await this.doDelete(req, res);
          break;
        default:
          res.sendError(405, `HTTP method ${method} not supported`);
      }
    } catch (err: any) {
      console.error(`Servlet exception in ${this.constructor.name}:`, err);
      res.sendError(500, err.message || 'Internal Server Error');
    }
  }

  protected async doGet(req: HttpServletRequest, res: HttpServletResponse): Promise<void> {
    res.sendError(405, 'GET method not implemented');
  }

  protected async doPost(req: HttpServletRequest, res: HttpServletResponse): Promise<void> {
    res.sendError(405, 'POST method not implemented');
  }

  protected async doPut(req: HttpServletRequest, res: HttpServletResponse): Promise<void> {
    res.sendError(405, 'PUT method not implemented');
  }

  protected async doDelete(req: HttpServletRequest, res: HttpServletResponse): Promise<void> {
    res.sendError(405, 'DELETE method not implemented');
  }
}
