
import React, { useEffect, useMemo, useState } from 'react';
import { useAuthStore } from '@/store';
import API_ENDPOINTS, { api } from '@/utils/api';

// Modal component for viewing and replying
const Modal = ({ open, onClose, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-xl anim-scale-in">
        <div className="flex justify-end p-2">
          <button onClick={onClose} className="p-1 text-gray-500 hover:text-gray-700">✕</button>
        </div>
        <div className="px-6 pb-6">{children}</div>
      </div>
    </div>
  );
};

// Applications Content Component
const Applications = () => {
  const { user } = useAuthStore();

  // Principal inbox state
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all'); // all | unread | read

  const isPrincipal = user?.facultyRole === 'principal';

  const fetchApplications = async (opts = {}) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      params.set('type', 'query');
      params.set('limit', '100');
      if (opts.status === 'unread') params.set('isRead', 'false');
      if (opts.status === 'read') params.set('isRead', 'true');
      const url = `${API_ENDPOINTS.NOTIFICATIONS.BASE}?${params.toString()}`;
      const data = await api.get(url);
      const list = Array.isArray(data.data) ? data.data : (data.notifications || data || []);
      setItems(list);
    } catch (e) {
      setError(e.message || 'Failed to load incoming applications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isPrincipal) return;
    fetchApplications({ status: statusFilter });
  }, [isPrincipal, statusFilter]);

  const onSendReply = async () => {
    if (!selected?.sender?.id || !reply.trim()) return;
    setSending(true);
    try {
      await api.post(API_ENDPOINTS.NOTIFICATIONS.BASE, {
        recipientId: selected.sender.id,
        targetRole: 'student',
        type: 'query',
        title: `Re: ${selected.title || 'Application'}`,
        message: reply.trim(),
        priority: 'medium'
      });
      setReply('');
      setSelected(null);
    } catch (e) {
      alert(e.message || 'Failed to send reply');
    } finally {
      setSending(false);
    }
  };

  if (isPrincipal) {
    return (
      <div className="p-3 lg:p-6">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-4 gap-3">
          <h2 className="text-xl lg:text-2xl font-semibold text-gray-800">Incoming Applications</h2>
          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-2 text-sm"
              title="Filter by status"
            >
              <option value="all">All</option>
              <option value="unread">Unread</option>
              <option value="read">Read</option>
            </select>
            <button onClick={() => fetchApplications({ status: statusFilter })} className="px-3 py-2 text-sm bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200">Refresh</button>
          </div>
        </div>
        {error && <div className="mb-3 p-3 rounded bg-red-50 text-red-700 border border-red-200">{error}</div>}
        {loading ? (
          <div>Loading...</div>
        ) : (
          <div className="overflow-x-auto bg-white rounded-lg shadow-md border border-gray-200">
            <table className="min-w-full text-left">
              <thead>
                <tr className="bg-gray-100 text-gray-600 uppercase text-sm leading-normal">
                  <th className="py-3 px-6">Sender</th>
                  <th className="py-3 px-6">Role</th>
                  <th className="py-3 px-6">Subject</th>
                  <th className="py-3 px-6">Received</th>
                  <th className="py-3 px-6">Status</th>
                </tr>
              </thead>
              <tbody className="text-gray-600 text-sm font-light">
                {items.map(n => (
                  <tr key={n.id} className="border-b border-gray-200 hover:bg-gray-50 cursor-pointer" onClick={() => setSelected(n)}>
                    <td className="py-3 px-6">{n.sender ? `${n.sender.firstName || ''} ${n.sender.lastName || ''}`.trim() : '—'}</td>
                    <td className="py-3 px-6 capitalize">{n.sender?.userType || '—'}</td>
                    <td className="py-3 px-6">{n.title || '—'}</td>
                    <td className="py-3 px-6">{n.createdAt ? new Date(n.createdAt).toLocaleString() : '—'}</td>
                    <td className="py-3 px-6">{n.isRead ? 'Read' : 'Unread'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Modal open={!!selected} onClose={() => setSelected(null)}>
          {selected && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold">{selected.title || 'Application'}</h3>
              <div className="text-sm text-gray-700">
                <p><strong>Name:</strong> {selected.sender ? `${selected.sender.firstName || ''} ${selected.sender.lastName || ''}`.trim() : '—'}</p>
                <p><strong>Role:</strong> {selected.sender?.userType || '—'}</p>
              </div>
              <div className="bg-gray-50 p-3 rounded border border-gray-200 whitespace-pre-wrap text-sm text-gray-800">
                {selected.message || '—'}
              </div>
              <div className="pt-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Reply</label>
                <textarea className="w-full border border-gray-300 rounded-md p-2 text-sm" rows="4" value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Type your reply..." />
                <div className="flex justify-end mt-2">
                  <button disabled={sending || !reply.trim()} onClick={onSendReply} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50">
                    {sending ? 'Sending...' : 'Send Reply'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </Modal>
      </div>
    );
  }

  // HOD view: apply to Principal and inbox from faculty
  if (user?.facultyRole === 'hod') {
    const [hodSubject, setHodSubject] = useState('');
    const [hodMessage, setHodMessage] = useState('');

    const sendToPrincipal = async (e) => {
      e.preventDefault();
      try {
        await api.post(API_ENDPOINTS.NOTIFICATIONS.BASE, {
          sendTo: 'principal',
          type: 'query',
          title: hodSubject,
          message: hodMessage,
          priority: 'medium'
        });
        setHodSubject('');
        setHodMessage('');
        alert('Application sent to Principal');
      } catch (err) {
        alert(err.message || 'Failed to send');
      }
    };

    const [facultyInbox, setFacultyInbox] = useState([]);
    const [iboxLoading, setIboxLoading] = useState(true);
    const [iboxError, setIboxError] = useState('');

    useEffect(() => {
      const loadInbox = async () => {
        setIboxLoading(true);
        setIboxError('');
        try {
          const data = await api.get(`${API_ENDPOINTS.NOTIFICATIONS.BASE}?type=query&limit=100`);
          const list = Array.isArray(data.data) ? data.data : (data.notifications || data || []);
          // Only incoming messages (recipient is current HOD) and sent by faculty
          setFacultyInbox(list.filter(n => n.recipientId === user.id && n.sender?.userType === 'faculty'));
        } catch (e) {
          setIboxError(e.message || 'Failed to load inbox');
        } finally {
          setIboxLoading(false);
        }
      };
      loadInbox();
    }, [user?.id]);

    return (
      <div className="p-3 lg:p-6 space-y-6">
        <div>
          <h2 className="text-xl lg:text-2xl font-semibold text-gray-800 mb-4">Apply to Principal</h2>
          <form onSubmit={sendToPrincipal} className="bg-white p-4 lg:p-6 rounded-xl shadow-md border border-gray-200 space-y-3">
            <input value={hodSubject} onChange={(e)=>setHodSubject(e.target.value)} placeholder="Subject" className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" required />
            <textarea value={hodMessage} onChange={(e)=>setHodMessage(e.target.value)} placeholder="Message" rows="4" className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" required />
            <div className="flex justify-end">
              <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">Send</button>
            </div>
          </form>
        </div>

        <div>
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-xl lg:text-2xl font-semibold text-gray-800">Inbox (from Faculty)</h2>
            <button onClick={()=>{
              // quick reload
              (async ()=>{
                setIboxLoading(true); setIboxError('');
                try{
                  const data = await api.get(`${API_ENDPOINTS.NOTIFICATIONS.BASE}?type=query&limit=100`);
                  const list = Array.isArray(data.data) ? data.data : (data.notifications || data || []);
                  setFacultyInbox(list.filter(n => n.recipientId === user.id && n.sender?.userType === 'faculty'));
                }catch(e){ setIboxError(e.message||'Failed'); } finally{ setIboxLoading(false);}
              })();
            }} className="px-3 py-2 text-sm bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200">Refresh</button>
          </div>
          {iboxError && <div className="mb-3 p-3 rounded bg-red-50 text-red-700 border border-red-200">{iboxError}</div>}
          {iboxLoading ? (
            <div>Loading...</div>
          ) : (
            <div className="overflow-x-auto bg-white rounded-lg shadow-md border border-gray-200">
              <table className="min-w-full text-left">
                <thead>
                  <tr className="bg-gray-100 text-gray-600 uppercase text-sm leading-normal">
                    <th className="py-3 px-6">Sender</th>
                    <th className="py-3 px-6">Subject</th>
                    <th className="py-3 px-6">Received</th>
                  </tr>
                </thead>
                <tbody className="text-gray-600 text-sm font-light">
                  {facultyInbox.map(n => (
                    <tr key={n.id} className="border-b border-gray-200 hover:bg-gray-50 cursor-pointer" onClick={() => setSelected(n)}>
                      <td className="py-3 px-6">{n.sender ? `${n.sender.firstName || ''} ${n.sender.lastName || ''}`.trim() : '—'}</td>
                      <td className="py-3 px-6">{n.title || '—'}</td>
                      <td className="py-3 px-6">{n.createdAt ? new Date(n.createdAt).toLocaleString() : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <Modal open={!!selected} onClose={() => setSelected(null)}>
          {selected && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold">{selected.title || 'Application'}</h3>
              <div className="bg-gray-50 p-3 rounded border border-gray-200 whitespace-pre-wrap text-sm text-gray-800">
                {selected.message || '—'}
              </div>
              <div className="pt-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Reply</label>
                <textarea className="w-full border border-gray-300 rounded-md p-2 text-sm" rows="4" value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Type your reply..." />
                <div className="flex justify-end mt-2">
                  <button disabled={sending || !reply.trim()} onClick={onSendReply} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50">
                    {sending ? 'Sending...' : 'Send Reply'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </Modal>
      </div>
    );
  }

  // Regular faculty: only Apply to Principal
  const [fSubject, setFSubject] = useState('');
  const [fMessage, setFMessage] = useState('');
  const submitFaculty = async (e) => {
    e.preventDefault();
    try {
      await api.post(API_ENDPOINTS.NOTIFICATIONS.BASE, {
        sendTo: 'principal',
        type: 'query',
        title: fSubject,
        message: fMessage,
        priority: 'medium'
      });
      setFSubject('');
      setFMessage('');
      alert('Application sent to Principal');
    } catch (err) {
      alert(err.message || 'Failed to send');
    }
  };

  return (
    <div className="p-3 lg:p-6">
      <h2 className="text-xl lg:text-2xl font-semibold text-gray-800 mb-4">Apply to Principal</h2>
      <form onSubmit={submitFaculty} className="bg-white p-4 lg:p-6 rounded-xl shadow-md border border-gray-200 space-y-3 max-w-2xl">
        <input value={fSubject} onChange={(e)=>setFSubject(e.target.value)} placeholder="Subject" className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" required />
        <textarea value={fMessage} onChange={(e)=>setFMessage(e.target.value)} placeholder="Message" rows="4" className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" required />
        <div className="flex justify-end">
          <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">Send</button>
        </div>
      </form>
    </div>
  );
};

export default Applications;
