import React, { useState, useEffect } from 'react';
import { Plus, Search, MoreHorizontal, CheckCircle, XCircle, Clock } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/utils';

interface Applicant {
  id: string | number;
  name: string;
  email: string;
  position: string;
  status: 'Applied' | 'Interview' | 'Hired' | 'Rejected';
  applied_date: string;
  notes: string;
}

export default function Recruitment() {
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    position: '',
    notes: '',
  });

  useEffect(() => {
    fetchApplicants();
  }, []);

  async function fetchApplicants() {
    try {
      const res = await fetch('/api/applicants');
      const data = await res.json();
      setApplicants(data);
    } catch (error) {
      console.error('Failed to fetch applicants:', error);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch('/api/applicants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        setIsModalOpen(false);
        fetchApplicants();
        setFormData({ name: '', email: '', position: '', notes: '' });
      }
    } catch (error) {
      console.error('Failed to add applicant:', error);
    }
  }

  async function updateStatus(id: number, status: string) {
    try {
      const res = await fetch(`/api/applicants/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        fetchApplicants();
      }
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  }

  const filteredApplicants = applicants.filter(app =>
    app.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    app.position.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Hired': return 'bg-green-100 text-green-800';
      case 'Rejected': return 'bg-red-100 text-red-800';
      case 'Interview': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-blue-100 text-blue-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Recruitment</h1>
        <Button onClick={() => setIsModalOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> Add Applicant
        </Button>
      </div>

      <div className="flex items-center space-x-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
          <Input
            placeholder="Search applicants..."
            className="pl-9"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredApplicants.map((applicant) => (
          <Card key={applicant.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
              <div>
                <CardTitle className="text-base font-semibold">{applicant.name}</CardTitle>
                <p className="text-sm text-gray-500">{applicant.position}</p>
              </div>
              <span className={cn("px-2.5 py-0.5 rounded-full text-xs font-medium", getStatusColor(applicant.status))}>
                {applicant.status}
              </span>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm text-gray-600">
                <div className="flex items-center">
                  <span className="truncate">{applicant.email}</span>
                </div>
                <div className="flex items-center text-xs text-gray-400">
                  <Clock className="mr-1 h-3 w-3" /> Applied: {applicant.applied_date}
                </div>
                {applicant.notes && (
                  <p className="text-xs italic text-gray-500 mt-2 line-clamp-2">"{applicant.notes}"</p>
                )}
              </div>
              <div className="mt-4 flex justify-end space-x-2">
                {applicant.status !== 'Hired' && applicant.status !== 'Rejected' && (
                  <>
                    <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => updateStatus(applicant.id, 'Interview')}>
                      Interview
                    </Button>
                    <Button variant="primary" size="sm" className="h-8 text-xs bg-green-600 hover:bg-green-700" onClick={() => updateStatus(applicant.id, 'Hired')}>
                      Hire
                    </Button>
                    <Button variant="ghost" size="sm" className="h-8 text-xs text-red-600 hover:bg-red-50" onClick={() => updateStatus(applicant.id, 'Rejected')}>
                      Reject
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add New Applicant">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Full Name</label>
            <Input required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Email</label>
            <Input required type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Position Applied For</label>
            <Input required value={formData.position} onChange={e => setFormData({...formData, position: e.target.value})} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Notes</label>
            <textarea 
              className="flex min-h-[80px] w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:cursor-not-allowed disabled:opacity-50"
              value={formData.notes}
              onChange={e => setFormData({...formData, notes: e.target.value})}
            />
          </div>
          <div className="flex justify-end space-x-2 mt-6">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit">Add Applicant</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
