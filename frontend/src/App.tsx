import { useState } from 'react';
import axios from 'axios';
import { AnimatePresence, motion } from 'framer-motion';
import { 
  AlertCircle, CheckCircle2, ChevronRight, GitMerge, 
  LayoutGrid, ListTree, RefreshCcw, Send, TreePine 
} from 'lucide-react';

interface StructureModel {
  root: string;
  tree: any;
  depth?: number;
  has_cycle?: boolean;
}

interface ServerResponse {
  user_id: string;
  email_id: string;
  college_roll_number: string;
  hierarchies: StructureModel[];
  invalid_entries: string[];
  duplicate_edges: string[];
  summary: {
    total_trees: number;
    total_cycles: number;
    largest_tree_root: string;
  };
}

const TreeVisualizer = ({ payload, depth = 0 }: { payload: any, depth?: number }) => {
  if (!payload || Object.keys(payload).length === 0) return null;

  return (
    <div className={`flex flex-col gap-2 ${depth > 0 ? 'ml-6 pl-4 border-l border-slate-200' : ''}`}>
      {Object.entries(payload).map(([k, v]: [string, any]) => (
        <div key={k} className="flex flex-col gap-2">
          <div className="flex items-center gap-2 group">
            <div className="p-1.5 bg-primary-50 text-primary-600 rounded-lg transition-all group-hover:bg-primary-600 group-hover:text-white">
              <ChevronRight className="w-3 h-3" />
            </div>
            <span className="text-sm font-bold font-mono text-slate-700">{k}</span>
          </div>
          <TreeVisualizer payload={v} depth={depth + 1} />
        </div>
      ))}
    </div>
  );
};

const filterChoices = ['Summary', 'Hierarchies', 'Exceptions'];

export default function ApplicationMain() {
  const [reqBody, setReqBody] = useState('{\n  "data": ["A->B", "A->C", "B->D", "C->E", "E->F", "X->Y", "Y->Z", "Z->X", "P->Q", "Q->R", "G->H", "G->H", "G->I", "hello", "1->2", "A->"]\n}');
  const [serverData, setServerData] = useState<ServerResponse | null>(null);
  const [fetchErr, setFetchErr] = useState<string | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);
  
  const [activeFilters, setActiveFilters] = useState<string[]>(['Summary', 'Hierarchies', 'Exceptions']);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const switchFilterState = (targetOption: string) => {
    setActiveFilters((curr) => 
      curr.includes(targetOption) 
        ? curr.filter((val) => val !== targetOption) 
        : [...curr, targetOption]
    );
  };

  const dispatchRequest = async () => {
    setLoadingStatus(true);
    setFetchErr(null);
    try {
      const parsedPayload = JSON.parse(reqBody);
      const res = await axios.post('http://localhost:5000/bfhl', parsedPayload);
      setServerData(res.data);
    } catch (e: any) {
      setFetchErr(e?.response?.data?.message || e?.message || 'Error occurred while contacting server');
      setServerData(null);
    } finally {
      setLoadingStatus(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="mx-auto max-w-6xl">
        <header className="mb-12 text-center">
          <motion.div 
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="flex justify-center items-center gap-3 mb-4"
          >
            <div className="bg-primary-600 rounded-2xl p-3 shadow-lg shadow-primary-200">
              <TreePine className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-4xl text-slate-900 font-extrabold tracking-tight">
              SRM Hierarchy <span className="text-primary-600">Processor</span>
            </h1>
          </motion.div>
          <p className="text-slate-600 text-lg bg-transparent mx-auto max-w-2xl font-medium">
            Analyze node relationships with tree construction, cycle detection, and structured summaries.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex flex-col gap-6 lg:col-span-5"
          >
            <div className="p-6 relative bg-white border border-slate-100 rounded-3xl shadow-xl shadow-slate-200/60 overflow-hidden">
              <div className="flex justify-between items-center mb-4">
                <label className="text-sm font-semibold uppercase flex items-center gap-2 text-slate-700 tracking-wider">
                  <ListTree className="w-4 h-4 text-primary-500" />
                  JSON Input
                </label>
                {loadingStatus && (
                  <RefreshCcw className="w-4 h-4 animate-spin text-primary-500" />
                )}
              </div>
              <textarea
                value={reqBody}
                onChange={(ev) => setReqBody(ev.target.value)}
                className="w-full h-80 bg-slate-50 rounded-2xl p-4 font-mono text-sm border focus:ring-primary-500 border-slate-200 resize-none outline-none focus:ring-2 focus:border-transparent transition-all"
                spellCheck={false}
              />
              <button
                onClick={dispatchRequest}
                disabled={loadingStatus}
                className="mt-6 flex w-full py-4 text-white font-bold bg-primary-600 hover:bg-primary-700 disabled:bg-primary-300 rounded-2xl gap-2 justify-center items-center shadow-lg active:scale-[0.98] shadow-primary-200 transition-all"
              >
                <Send className="w-5 h-5" />
                {loadingStatus ? 'Processing...' : 'Analyze Hierarchy'}
              </button>
            </div>

            {fetchErr && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-start gap-3 p-4 bg-red-50 border border-red-100 rounded-2xl"
              >
                <AlertCircle className="w-5 h-5 mt-0.5 text-red-500 shrink-0" />
                <p className="text-sm font-medium text-red-700">{fetchErr}</p>
              </motion.div>
            )}
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-7"
          >
            <AnimatePresence mode="wait">
              {serverData ? (
                <motion.div 
                  key="view-results"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="space-y-6"
                >
                  <div className="relative">
                    <button
                      onClick={() => setDropdownOpen(!dropdownOpen)}
                      className="flex p-4 w-full bg-white justify-between items-center rounded-2xl border transition-all border-slate-200 hover:border-primary-300 shadow-sm"
                    >
                      <div className="flex gap-3 items-center">
                        <LayoutGrid className="w-5 h-5 text-primary-500" />
                        <span className="font-semibold text-slate-700">Filter Response</span>
                        <div className="flex gap-2">
                          {activeFilters.map(str => (
                            <span key={str} className="px-2 py-0.5 bg-primary-50 font-bold rounded-md text-[10px] uppercase text-primary-700">
                              {str}
                            </span>
                          ))}
                        </div>
                      </div>
                      <RefreshCcw className={`w-4 h-4 transition-transform text-slate-400 ${dropdownOpen ? 'rotate-180' : ''}`} />
                    </button>

                    <AnimatePresence>
                      {dropdownOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 10 }}
                          className="flex absolute z-10 p-2 mt-2 w-full flex-col gap-1 bg-white border border-slate-100 rounded-2xl shadow-2xl"
                        >
                          {filterChoices.map(opt => (
                            <button
                              key={opt}
                              onClick={() => switchFilterState(opt)}
                              className={`flex p-3 justify-between items-center transition-all rounded-xl ${
                                activeFilters.includes(opt) 
                                  ? 'bg-primary-50 text-primary-700' 
                                  : 'text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              <span className="text-sm font-bold uppercase tracking-wider">{opt}</span>
                              {activeFilters.includes(opt) && <CheckCircle2 className="w-4 h-4" />}
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {activeFilters.includes('Summary') && (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div className="p-6 bg-white border border-slate-100 rounded-3xl shadow-lg shadow-slate-100">
                        <p className="mb-1 text-[10px] font-bold tracking-widest text-slate-400 uppercase">Total Trees</p>
                        <p className="text-3xl font-black text-primary-600">{serverData.summary.total_trees}</p>
                      </div>
                      <div className="p-6 bg-white border border-slate-100 rounded-3xl shadow-lg shadow-slate-100">
                        <p className="mb-1 text-[10px] font-bold tracking-widest text-slate-400 uppercase">Total Cycles</p>
                        <p className="text-3xl font-black text-orange-600">{serverData.summary.total_cycles}</p>
                      </div>
                      <div className="p-6 bg-white border border-slate-100 rounded-3xl shadow-lg shadow-slate-100">
                        <p className="mb-1 text-[10px] font-bold tracking-widest text-slate-400 uppercase">Largest Tree Root</p>
                        <p className="text-3xl font-black text-green-600">{serverData.summary.largest_tree_root || 'N/A'}</p>
                      </div>
                    </div>
                  )}

                  {activeFilters.includes('Hierarchies') && (
                    <div className="space-y-4">
                      {serverData.hierarchies.map((hierObj, idx) => (
                        <div key={idx} className="p-8 bg-white border border-slate-100 rounded-3xl shadow-xl shadow-slate-200/60">
                          <div className="flex justify-between items-center mb-6">
                            <div className="flex gap-3 items-center">
                              <div className={`p-2 rounded-xl ${hierObj.has_cycle ? 'text-orange-600 bg-orange-50' : 'text-primary-600 bg-primary-50'}`}>
                                <GitMerge className={`w-5 h-5 ${hierObj.has_cycle ? '' : 'rotate-180'}`} />
                              </div>
                              <h3 className="text-lg font-bold text-slate-800">Root: {hierObj.root}</h3>
                            </div>
                            {!hierObj.has_cycle && (
                              <span className="px-3 py-1 text-xs font-bold bg-green-50 text-green-700 rounded-full border border-green-100">
                                Depth: {hierObj.depth}
                              </span>
                            )}
                            {hierObj.has_cycle && (
                              <span className="px-3 py-1 text-xs font-bold bg-orange-50 text-orange-700 rounded-full border border-orange-100">
                                Cycle Detected
                              </span>
                            )}
                          </div>

                          <div className="p-6 bg-slate-50 border border-slate-100 rounded-2xl">
                            {hierObj.has_cycle ? (
                              <p className="text-sm italic text-slate-400">Empty tree structure due to cycle.</p>
                            ) : (
                              <TreeVisualizer payload={hierObj.tree} />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeFilters.includes('Exceptions') && (serverData.invalid_entries.length > 0 || serverData.duplicate_edges.length > 0) && (
                    <div className="p-6 bg-white border border-slate-100 rounded-3xl shadow-lg shadow-slate-100">
                       <h3 className="mb-4 text-sm font-bold uppercase text-slate-800">Processing Exceptions</h3>
                       <div className="space-y-4">
                         {serverData.invalid_entries.length > 0 && (
                           <div>
                             <p className="mb-2 text-xs font-semibold text-red-600">Invalid Format:</p>
                             <div className="flex flex-wrap gap-2">
                               {serverData.invalid_entries.map((badItem, x) => (
                                 <span key={x} className="px-2 py-1 text-[10px] bg-red-50 text-red-600 border border-red-100 rounded">{badItem}</span>
                               ))}
                             </div>
                           </div>
                         )}
                         {serverData.duplicate_edges.length > 0 && (
                           <div>
                             <p className="mb-2 text-xs font-semibold text-orange-600">Duplicate Edges:</p>
                             <div className="flex flex-wrap gap-2">
                               {serverData.duplicate_edges.map((dupItem, y) => (
                                 <span key={y} className="px-2 py-1 text-[10px] bg-orange-50 rounded border text-orange-600 border-orange-100">{dupItem}</span>
                               ))}
                             </div>
                           </div>
                         )}
                       </div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-4 justify-between pt-8 border-t border-slate-200 text-[10px] font-bold tracking-widest uppercase text-slate-400">
                    <div className="flex flex-col gap-1">
                      <span className="text-slate-300">User ID</span>
                      <span className="text-slate-500">{serverData.user_id}</span>
                    </div>
                    <div className="flex flex-col gap-1 text-center">
                      <span className="text-slate-300">Email</span>
                      <span className="text-slate-500">{serverData.email_id}</span>
                    </div>
                    <div className="flex flex-col gap-1 text-right">
                      <span className="text-slate-300">Roll Number</span>
                      <span className="text-slate-500">{serverData.college_roll_number}</span>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <div className="flex flex-col justify-center items-center p-12 h-full text-center bg-white rounded-3xl border-2 border-dashed border-slate-200">
                  <div className="p-4 mb-4 bg-slate-50 rounded-full">
                    <Send className="w-8 h-8 text-slate-300" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-400">Ready to Analyze</h3>
                  <p className="mt-2 max-w-xs text-sm text-slate-400">
                    Paste your node list JSON and click analyze to visualize the hierarchical structure.
                  </p>
                </div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
