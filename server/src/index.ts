import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import { seedIfEmpty } from './db/seed';
import { syncOverdueRequests } from './db/database';
import authRouter from './routes/auth';
import categoriesRouter from './routes/categories';
import categoriesAdminRouter from './routes/categoriesAdmin';
import equipmentsRouter from './routes/equipments';
import equipmentsManageRouter from './routes/equipmentsManage';
import requestsRouter from './routes/requests';
import managerRequestsRouter from './routes/managerRequests';
import maintenanceReportRouter from './routes/maintenanceReport';
import maintenanceManageRouter from './routes/maintenanceManage';
import dashboardRouter from './routes/dashboard';
import usersRouter from './routes/users';

const app = express();
const PORT = Number(process.env.PORT) || 3001;

seedIfEmpty();
syncOverdueRequests();

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRouter);

// Categories: Part 1 GET, Part 3 Admin CRUD
app.use('/api/categories', categoriesRouter);
app.use('/api/categories', categoriesAdminRouter);

// Equipments: Part 1 GET, Part 2 Manager/Admin CRUD
app.use('/api/equipments', equipmentsRouter);
app.use('/api/equipments', equipmentsManageRouter);

// Borrow Requests: Part 1 Member endpoints, Part 2 Manager/Admin workflow
app.use('/api/requests', requestsRouter);
app.use('/api/requests', managerRequestsRouter);

// Maintenance: Part 1 issue report, Part 2 Manager/Admin log management
app.use('/api/maintenance', maintenanceReportRouter);
app.use('/api/maintenance', maintenanceManageRouter);

// Admin Analytics & Users: Part 3
app.use('/api/dashboard', dashboardRouter);
app.use('/api/users', usersRouter);

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[API Error]', err);
  res.status(500).json({ message: 'Đã xảy ra lỗi hệ thống. Vui lòng thử lại.' });
});

app.listen(PORT, () => {
  console.log(`[Server] Club Equipment API listening on http://localhost:${PORT}`);
});
