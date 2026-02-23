import React, { useState, useEffect } from 'react';
import { Plus, DollarSign, Calendar, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/utils';

interface PayrollRecord {
  id: string | number;
  employee_id: string | number;
  employee_name: string;
  role: string;
  department: string;
  pay_period: string;
  salary_paid: number;
  payment_date: string;
  status: string;
}

interface Employee {
  id: string | number;
  name: string;
  salary: number;
}

export default function Payroll() {
  const [payrollHistory, setPayrollHistory] = useState<PayrollRecord[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    employee_id: '',
    pay_period: new Date().toISOString().slice(0, 7), // YYYY-MM
    salary_paid: '',
  });

  useEffect(() => {
    fetchPayroll();
    fetchEmployees();
  }, []);

  async function fetchPayroll() {
    try {
      const res = await fetch('/api/payroll');
      const data = await res.json();
      setPayrollHistory(data);
    } catch (error) {
      console.error('Failed to fetch payroll:', error);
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
      const res = await fetch('/api/payroll/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        setIsModalOpen(false);
        fetchPayroll();
        setFormData({ employee_id: '', pay_period: new Date().toISOString().slice(0, 7), salary_paid: '' });
      }
    } catch (error) {
      console.error('Failed to process payroll:', error);
    }
  }

  const handleEmployeeSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const empId = e.target.value;
    const employee = employees.find(emp => emp.id.toString() === empId.toString());
    setFormData({
      ...formData,
      employee_id: empId,
      salary_paid: employee ? employee.salary.toString() : '',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Payroll Processing</h1>
        <Button onClick={() => setIsModalOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> Process New Payment
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="bg-indigo-50 border-indigo-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-indigo-900 text-sm font-medium">Total Paid (This Month)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-indigo-700">
              ${payrollHistory
                .filter(p => p.payment_date.startsWith(new Date().toISOString().slice(0, 7)))
                .reduce((acc, curr) => acc + curr.salary_paid, 0)
                .toLocaleString()}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Payment History</CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-500 uppercase bg-gray-50 border-b">
              <tr>
                <th className="px-6 py-3">Employee</th>
                <th className="px-6 py-3">Role</th>
                <th className="px-6 py-3">Pay Period</th>
                <th className="px-6 py-3">Amount</th>
                <th className="px-6 py-3">Date Paid</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {payrollHistory.map((record) => (
                <tr key={record.id} className="bg-white border-b hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium text-gray-900">{record.employee_name}</td>
                  <td className="px-6 py-4 text-gray-500">{record.role}</td>
                  <td className="px-6 py-4">{record.pay_period}</td>
                  <td className="px-6 py-4 font-medium">${record.salary_paid.toLocaleString()}</td>
                  <td className="px-6 py-4 text-gray-500">{record.payment_date}</td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      {record.status}
                    </span>
                  </td>
                </tr>
              ))}
              {payrollHistory.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                    No payroll records found. Process a payment to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Process Payroll">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Select Employee</label>
            <select
              className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              value={formData.employee_id}
              onChange={handleEmployeeSelect}
              required
            >
              <option value="">Select an employee...</option>
              {employees.map(emp => (
                <option key={emp.id} value={emp.id}>{emp.name}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Pay Period (Month)</label>
            <Input 
              type="month" 
              required 
              value={formData.pay_period} 
              onChange={e => setFormData({...formData, pay_period: e.target.value})} 
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Salary Amount</label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-gray-500">$</span>
              <Input 
                type="number" 
                className="pl-7" 
                required 
                value={formData.salary_paid} 
                onChange={e => setFormData({...formData, salary_paid: e.target.value})} 
              />
            </div>
          </div>
          
          <div className="flex justify-end space-x-2 mt-6">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit">Process Payment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
