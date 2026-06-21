import { useEffect, useState } from 'react';
import { getFormHistory, type FormHistoryEntry } from '../../storage/vault';
import { useVault } from '../context/VaultContext';
import { Bell, ChevronRight, User as UserIcon, Folder, FileText, Upload, Puzzle, CheckCircle2, Zap, TrendingUp } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

export default function DashboardPage() {
  const [history, setHistory] = useState<FormHistoryEntry[]>([]);
  const { profile } = useVault();
  const navigate = useNavigate();

  useEffect(() => {
    getFormHistory().then(setHistory).catch(console.error);
  }, []);

  // Calculate profile progress
  let filledFields = 0;
  const totalFields = 28; // Estimated total fields in a complete profile

  if (profile) {
    const countKeys = (obj: any) => {
      let count = 0;
      if (!obj) return 0;
      for (const key of Object.keys(obj)) {
        if (typeof obj[key] === 'string' && obj[key].trim() !== '') count++;
      }
      return count;
    };
    filledFields += countKeys(profile.personal);
    filledFields += countKeys(profile.contact);
    filledFields += countKeys(profile.address);
    filledFields += countKeys(profile.parents);
    if (profile.education && profile.education.length > 0) {
      filledFields += countKeys(profile.education[0]);
    }
  }

  const progressPercentage = Math.min(Math.round((filledFields / totalFields) * 100), 100) || 0;
  const fieldsRemaining = Math.max(totalFields - filledFields, 0);
  const documentCount = profile?.documents?.length || 0;

  return (
    <div className="w-full max-w-[1000px] mx-auto p-8 animate-fade-in text-[#F8FAFC]">
      {/* Header */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-1">Dashboard</h1>
          <p className="text-[#94A3B8] text-sm">Here's an overview of your profile and activity.</p>
        </div>
        <div className="flex items-center gap-4">
          <button className="w-10 h-10 rounded-full bg-[#111827] border border-white/5 flex items-center justify-center text-[#94A3B8] hover:text-white transition-colors">
            <Bell size={18} />
          </button>
          <div className="w-10 h-10 rounded-full bg-[#7C3AED] flex items-center justify-center text-white font-bold text-sm cursor-pointer hover:opacity-90 transition-opacity">
            {profile?.personal?.firstName?.[0] || 'A'}
            {profile?.personal?.lastName?.[0] || 'K'}
          </div>
        </div>
      </div>

      {/* Row 1: Profile Progress & Documents */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        {/* Profile Progress Card */}
        <div 
          onClick={() => navigate('/profile')}
          className="bg-[#111827] border border-white/5 rounded-2xl p-6 cursor-pointer hover:-translate-y-1 hover:shadow-lg hover:shadow-[#7C3AED]/10 hover:border-white/10 transition-all group"
        >
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#7C3AED]/10 flex items-center justify-center text-[#7C3AED]">
                <UserIcon size={20} />
              </div>
              <span className="font-semibold text-[15px]">Profile Progress</span>
            </div>
            <span className="text-[#7C3AED] text-sm font-medium flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
              View Profile <ChevronRight size={14} />
            </span>
          </div>

          <div className="mb-8">
            <div className="text-5xl font-bold text-[#2563EB] bg-clip-text text-transparent bg-gradient-to-r from-[#7C3AED] to-[#2563EB]">
              {progressPercentage}%
            </div>
            <div className="text-[#94A3B8] text-sm mt-1">Profile Complete</div>
          </div>

          <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden mb-4">
            <div 
              className="h-full bg-gradient-to-r from-[#7C3AED] to-[#2563EB] rounded-full transition-all duration-1000"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>

          {fieldsRemaining > 0 ? (
            <div className="inline-flex items-center px-3 py-1 rounded-full bg-[#7C3AED]/10 text-[#7C3AED] text-xs font-semibold">
              {fieldsRemaining} fields remaining
            </div>
          ) : (
            <div className="inline-flex items-center px-3 py-1 rounded-full bg-[#22C55E]/10 text-[#22C55E] text-xs font-semibold">
              Fully complete
            </div>
          )}
        </div>

        {/* Documents Card */}
        <div 
          onClick={() => navigate('/documents')}
          className="bg-[#111827] border border-white/5 rounded-2xl p-6 cursor-pointer hover:-translate-y-1 hover:shadow-lg hover:shadow-[#2563EB]/10 hover:border-white/10 transition-all group relative overflow-hidden"
        >
          <div className="flex justify-between items-center mb-6 relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#2563EB]/10 flex items-center justify-center text-[#2563EB]">
                <Folder size={20} />
              </div>
              <span className="font-semibold text-[15px]">Documents</span>
            </div>
            <span className="text-[#7C3AED] text-sm font-medium flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
              View Documents <ChevronRight size={14} />
            </span>
          </div>

          <div className="mb-2 relative z-10">
            <div className="text-5xl font-bold text-[#2563EB]">{documentCount}</div>
            <div className="font-semibold mt-2 text-[#F8FAFC]">Documents Uploaded</div>
            <div className="text-[#94A3B8] text-sm mt-1">Stored Locally</div>
          </div>

          {/* Abstract Folder Illustration */}
          <div className="absolute -bottom-4 -right-4 w-48 h-48 opacity-90 transition-transform group-hover:scale-105 duration-300">
            {/* Back folder tab */}
            <div className="absolute bottom-[20%] right-[10%] w-[120px] h-[90px] bg-[#6D28D9] rounded-xl transform -rotate-6 shadow-inner" />
            
            {/* Document sheet */}
            <div className="absolute bottom-[25%] right-[15%] w-[90px] h-[110px] bg-white rounded-lg shadow-sm flex flex-col gap-2 p-3 transform rotate-3">
               <div className="w-full h-2 bg-gray-200 rounded-full" />
               <div className="w-[80%] h-2 bg-gray-200 rounded-full" />
               <div className="w-[90%] h-2 bg-gray-200 rounded-full" />
               <div className="w-[60%] h-2 bg-gray-200 rounded-full" />
            </div>

            {/* Front folder cover */}
            <div className="absolute bottom-[10%] right-[10%] w-[130px] h-[80px] bg-gradient-to-tr from-[#7C3AED] to-[#A78BFA] rounded-xl shadow-lg border border-white/10 backdrop-blur-sm" />
            
            {/* Green Shield/Check Badge */}
            <div className="absolute bottom-[15%] right-[5%] w-10 h-10 bg-[#22C55E] rounded-full flex items-center justify-center shadow-lg border-2 border-[#111827]">
              <CheckCircle2 size={20} color="white" />
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Quick Actions */}
      <div className="mb-6">
        <h3 className="text-[15px] font-semibold flex items-center gap-2 mb-4 px-1 text-[#F8FAFC]">
          <Zap size={16} className="text-[#7C3AED]" fill="#7C3AED" /> Quick Actions
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div 
            onClick={() => navigate('/profile')}
            className="bg-[#111827] border border-white/5 rounded-2xl p-4 flex items-center gap-4 cursor-pointer hover:-translate-y-1 hover:border-white/10 hover:shadow-lg transition-all group"
          >
            <div className="w-12 h-12 rounded-xl bg-[#7C3AED]/10 flex items-center justify-center text-[#7C3AED] shrink-0">
              <FileText size={22} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-[14px] text-[#F8FAFC] truncate">Continue Profile</div>
              <div className="text-[#94A3B8] text-[12px] truncate">Complete your profile</div>
            </div>
            <ChevronRight size={16} className="text-[#94A3B8] opacity-50 group-hover:opacity-100 group-hover:text-white transition-all transform group-hover:translate-x-1" />
          </div>

          <div 
            onClick={() => navigate('/documents')}
            className="bg-[#111827] border border-white/5 rounded-2xl p-4 flex items-center gap-4 cursor-pointer hover:-translate-y-1 hover:border-white/10 hover:shadow-lg transition-all group"
          >
            <div className="w-12 h-12 rounded-xl bg-[#2563EB]/10 flex items-center justify-center text-[#2563EB] shrink-0">
              <Upload size={22} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-[14px] text-[#F8FAFC] truncate">Upload Document</div>
              <div className="text-[#94A3B8] text-[12px] truncate">Add to your vault</div>
            </div>
            <ChevronRight size={16} className="text-[#94A3B8] opacity-50 group-hover:opacity-100 group-hover:text-white transition-all transform group-hover:translate-x-1" />
          </div>

          <div 
            className="bg-[#111827] border border-white/5 rounded-2xl p-4 flex items-center gap-4 cursor-pointer hover:-translate-y-1 hover:border-white/10 hover:shadow-lg transition-all group"
            onClick={() => window.close()}
          >
            <div className="w-12 h-12 rounded-xl bg-[#22C55E]/10 flex items-center justify-center text-[#22C55E] shrink-0">
              <Puzzle size={22} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-[14px] text-[#F8FAFC] truncate">Open Extension</div>
              <div className="text-[#94A3B8] text-[12px] truncate">Start filling forms</div>
            </div>
            <ChevronRight size={16} className="text-[#94A3B8] opacity-50 group-hover:opacity-100 group-hover:text-white transition-all transform group-hover:translate-x-1" />
          </div>
        </div>
      </div>

      {/* Row 3: Recent Activity */}
      <div className="bg-[#111827] border border-white/5 rounded-2xl p-6 relative overflow-hidden">
        {/* Subtle background gradient */}
        <div className="absolute top-0 right-0 w-full h-full bg-gradient-to-b from-[#7C3AED]/5 to-transparent pointer-events-none" />
        
        <div className="flex justify-between items-center mb-8 relative z-10">
          <h3 className="text-[15px] font-semibold flex items-center gap-2 text-[#F8FAFC]">
            <TrendingUp size={16} className="text-[#7C3AED]" /> Recent Activity
          </h3>
          <Link to="/history" className="text-[#7C3AED] text-sm font-medium flex items-center gap-1 hover:text-[#A78BFA] transition-colors">
            View All Activity <ChevronRight size={14} />
          </Link>
        </div>

        <div className="relative z-10 flex gap-4 overflow-x-auto pb-4 scrollbar-hide snap-x">
          {history.length === 0 ? (
            <div className="text-[#94A3B8] text-sm py-4 w-full text-center">
              No activity yet. Your form filling history will appear here.
            </div>
          ) : (
            history.slice(0, 4).map((entry, index) => {
              const date = new Date(entry.filledAt);
              const isToday = new Date().toDateString() === date.toDateString();
              const timeString = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              
              const dateString = isToday 
                ? `Today, ${timeString}` 
                : `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${timeString}`;

              // Alternate colors for dots based on index
              const dotColors = ['bg-[#7C3AED]', 'bg-[#22C55E]', 'bg-[#2563EB]', 'bg-[#7C3AED]'];
              const color = dotColors[index % dotColors.length];

              return (
                <div key={entry.id} className="flex flex-col min-w-[220px] snap-start border-l border-white/10 relative pl-5 py-1">
                  {/* Timeline Dot */}
                  <div className={`absolute -left-[5px] top-2 w-[9px] h-[9px] rounded-full ${color} shadow-[0_0_8px_rgba(124,58,237,0.5)]`} />
                  
                  <div className="text-[11px] text-[#94A3B8] mb-2 uppercase tracking-wider font-semibold">{dateString}</div>
                  <div className="font-semibold text-[14px] text-[#F8FAFC] mb-1 line-clamp-1">{entry.title || new URL(entry.url).hostname}</div>
                  <div className="text-[13px] text-[#94A3B8] line-clamp-2">
                    {entry.fieldCount} fields auto-filled
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
