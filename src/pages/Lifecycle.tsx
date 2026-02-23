import React, { useState, useEffect } from 'react';
import { Activity, Calendar, UserPlus, Award, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/utils';

interface LifecycleEvent {
  id: string | number;
  employee_id: string | number;
  employee_name: string;
  event_type: string;
  event_date: string;
  description: string;
}

interface Employee {
  id: string | number;
  name: string;
}

export default function Lifecycle() {
  const [events, setEvents] = useState<LifecycleEvent[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    employee_id: '',
    event_type: 'Promotion',
    event_date: new Date().toISOString().split('T')[0],
    description: '',
  });

  useEffect(() => {
    fetchEvents();
    fetchEmployees();
  }, []);

  async function fetchEvents() {
    try {
      const res = await fetch('/api/lifecycle');
      const data = await res.json();
      setEvents(data);
    } catch (error) {
      console.error('Failed to fetch lifecycle events:', error);
    }
  }

  async function fetchEmployees() {
    try {
      const res = await fetch('/api/employees');
      const data = await res.json();
      setEmployees(data);
    } catch (error) {
      console.error('Failed to fetch employees:', error);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch('/api/lifecycle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        setIsModalOpen(false);
        fetchEvents();
        setFormData({
          employee_id: '',
          event_type: 'Promotion',
          event_date: new Date().toISOString().split('T')[0],
          description: '',
        });
      }
    } catch (error) {
      console.error('Failed to add event:', error);
    }
  }

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'Onboarding': return UserPlus;
      case 'Promotion': return Award;
      case 'Exit': return LogOut;
      default: return Activity;
    }
  };

  const getEventColor = (type: string) => {
    switch (type) {
      case 'Onboarding': return 'text-green-600 bg-green-100';
      case 'Promotion': return 'text-purple-600 bg-purple-100';
      case 'Exit': return 'text-red-600 bg-red-100';
      default: return 'text-blue-600 bg-blue-100';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Employee Lifecycle</h1>
        <Button onClick={() => setIsModalOpen(true)}>
          <Activity className="mr-2 h-4 w-4" /> Log Event
        </Button>
      </div>

      <div className="relative border-l border-gray-200 ml-3 space-y-8">
        {events.map((event) => {
          const Icon = getEventIcon(event.event_type);
          return (
            <div key={event.id} className="relative pl-8">
              <span className={cn(
                "absolute -left-4 top-1 flex h-8 w-8 items-center justify-center rounded-full ring-4 ring-white",
                getEventColor(event.event_type)
              )}>
                <Icon className="h-4 w-4" />
              </span>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {event.employee_name} <span className="text-gray-500 font-normal">- {event.event_type}</span>
                  </h3>
                  <p className="text-sm text-gray-500">{event.description}</p>
                </div>
                <time className="text-sm text-gray-400 mt-1 sm:mt-0">{event.event_date}</time>
              </div>
            </div>
          );
        })}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Log Lifecycle Event">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Employee</label>
            <select
              className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              value={formData.employee_id}
              onChange={e => setFormData({...formData, employee_id: e.target.value})}
              required
            >
              <option value="">Select Employee</option>
              {employees.map(emp => (
                <option key={emp.id} value={emp.id}>{emp.name}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Event Type</label>
            <select
              className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              value={formData.event_type}
              onChange={e => setFormData({...formData, event_type: e.target.value})}
            >
              <option value="Promotion">Promotion</option>
              <option value="Transfer">Transfer</option>
              <option value="Performance Review">Performance Review</option>
              <option value="Exit">Exit</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Date</label>
            <Input type="date" required value={formData.event_date} onChange={e => setFormData({...formData, event_date: e.target.value})} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Description</label>
            <textarea 
              className="flex min-h-[80px] w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:cursor-not-allowed disabled:opacity-50"
              value={formData.description}
              onChange={e => setFormData({...formData, description: e.target.value})}
            />
          </div>
          <div className="flex justify-end space-x-2 mt-6">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit">Log Event</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
