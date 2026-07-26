import React from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  AreaChart, 
  Area, 
  CartesianGrid,
  Legend
} from 'recharts';
import { BarChart3, TrendingUp, CheckCircle2, Clock, Star, Zap, Award } from 'lucide-react';

export default function AnalyticsView({ tasks, teamMembers }) {
  const total = tasks.length;
  const completed = tasks.filter(t => t.status === "Completed").length;
  const underReview = tasks.filter(t => t.status === "Under Review").length;
  const inProgress = tasks.filter(t => t.status === "In Progress").length;
  const notStarted = tasks.filter(t => t.status === "Not Started").length;

  // Data for Status Donut Chart
  const statusData = [
    { name: "Completed", value: completed, color: "#10B981" },
    { name: "Under Review", value: underReview, color: "#F59E0B" },
    { name: "In Progress", value: inProgress, color: "#06B6D4" },
    { name: "Not Started", value: notStarted, color: "#64748B" }
  ];

  // Data for Team Member Performance Bar Chart
  const memberPerformanceData = teamMembers
    .filter(m => m.role !== "Project Manager")
    .map(m => {
      const mTasks = tasks.filter(t => t.assignedTo === m.id);
      const mDone = mTasks.filter(t => t.status === "Completed").length;
      return {
        name: m.name.split(' ')[0],
        fullName: m.name,
        completed: mDone,
        assigned: mTasks.length,
        rating: m.rating
      };
    });

  // Data for Priority Breakdown
  const priorityData = [
    { priority: "Urgent", count: tasks.filter(t => t.priority === "Urgent").length, fill: "#EF4444" },
    { priority: "High", count: tasks.filter(t => t.priority === "High").length, fill: "#F59E0B" },
    { priority: "Medium", count: tasks.filter(t => t.priority === "Medium").length, fill: "#06B6D4" },
    { priority: "Low", count: tasks.filter(t => t.priority === "Low").length, fill: "#64748B" }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-white flex items-center space-x-2">
            <BarChart3 className="w-5 h-5 text-cyan-400" />
            <span>AI SEO Analytics & Performance Hub</span>
          </h1>
          <p className="text-xs text-slate-400">
            Real-time metric telemetry on task completion rates, velocity, and rating performance.
          </p>
        </div>

        <div className="flex items-center space-x-2 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-xs">
          <Zap className="w-4 h-4 text-cyan-400 animate-pulse" />
          <span className="text-slate-300 font-semibold">Sprint Velocity: <strong>94.2%</strong></span>
        </div>
      </div>

      {/* Top Telemetry KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-5 rounded-2xl border border-slate-800">
          <div className="text-xs text-slate-400 font-medium mb-1">Project Health Score</div>
          <div className="text-3xl font-extrabold text-cyan-400 font-mono">88%</div>
          <div className="text-[10px] text-emerald-400 mt-1">↑ 4.2% from last sprint</div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-800">
          <div className="text-xs text-slate-400 font-medium mb-1">Overall Completion Rate</div>
          <div className="text-3xl font-extrabold text-emerald-400 font-mono">
            {total > 0 ? Math.round((completed/total)*100) : 0}%
          </div>
          <div className="text-[10px] text-slate-400 mt-1">{completed} of {total} tasks verified</div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-800">
          <div className="text-xs text-slate-400 font-medium mb-1">Average Star Rating</div>
          <div className="text-3xl font-extrabold text-amber-400 font-mono flex items-center space-x-1">
            <Star className="w-6 h-6 fill-amber-400 text-amber-400 inline" />
            <span>4.8</span>
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Based on 14 reviews</div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-800">
          <div className="text-xs text-slate-400 font-medium mb-1">On-Time Delivery</div>
          <div className="text-3xl font-extrabold text-purple-400 font-mono">96.5%</div>
          <div className="text-[10px] text-slate-400 mt-1">Within target deadline</div>
        </div>
      </div>

      {/* Charts Row 1: Task Status Donut & Member Performance Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Task Distribution Donut Chart */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-800">
          <h3 className="text-sm font-bold text-slate-100 mb-1 flex items-center space-x-2">
            <Clock className="w-4 h-4 text-cyan-400" />
            <span>Task Breakdown by Status</span>
          </h3>
          <p className="text-xs text-slate-400 mb-4">Distribution across To Do, In Progress, Review, & Done.</p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={95}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} 
                  itemStyle={{ color: '#e2e8f0' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Legend */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-center text-xs">
            {statusData.map((s, idx) => (
              <div key={idx} className="bg-slate-900/60 p-2 rounded-xl border border-slate-800">
                <div className="flex items-center justify-center space-x-1.5 mb-1">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }}></span>
                  <span className="text-slate-400 text-[10px]">{s.name}</span>
                </div>
                <div className="font-mono font-bold text-slate-100">{s.value}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Member Performance Comparison Bar Chart */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-800">
          <h3 className="text-sm font-bold text-slate-100 mb-1 flex items-center space-x-2">
            <TrendingUp className="w-4 h-4 text-cyan-400" />
            <span>Team Member Task Completion</span>
          </h3>
          <p className="text-xs text-slate-400 mb-4">Comparison of assigned vs completed tasks per specialist.</p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={memberPerformanceData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} 
                  itemStyle={{ color: '#e2e8f0' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="assigned" name="Assigned Tasks" fill="#334155" radius={[6, 6, 0, 0]} />
                <Bar dataKey="completed" name="Completed Tasks" fill="#06B6D4" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Priority Distribution Chart */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-800">
        <h3 className="text-sm font-bold text-slate-100 mb-1">Tasks by Priority Level</h3>
        <p className="text-xs text-slate-400 mb-4">Volume of Urgent, High, Medium, and Low tasks across the project.</p>

        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={priorityData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis type="number" stroke="#64748b" fontSize={11} />
              <YAxis dataKey="priority" type="category" stroke="#64748b" fontSize={11} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} 
              />
              <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                {priorityData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
