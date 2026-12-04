import React from 'react';
import { useApp } from '../context/AppContext';
import { X, Bell, Trash2, CheckCheck, Clock, Tag, AlertCircle } from 'lucide-react';

interface NotificationsDialogProps {
  onDismiss: () => void;
}

export const NotificationsDialog: React.FC<NotificationsDialogProps> = ({ onDismiss }) => {
  const {
    notifications,
    markAllNotificationsAsRead,
    clearNotifications,
    deleteNotification
  } = useApp();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-md w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-gray-200 p-5 space-y-4 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#132238]" />
            <h3 className="text-base font-bold text-gray-900">Notifications</h3>
          </div>
          <button onClick={onDismiss} className="p-1 rounded-full text-gray-400 hover:text-gray-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Toolbar */}
        <div className="flex items-center justify-between text-xs text-gray-500 border-b border-gray-100 pb-2">
          <button
            onClick={markAllNotificationsAsRead}
            className="flex items-center gap-1 font-semibold text-[#132238] hover:underline"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Mark all read
          </button>
          <button
            onClick={clearNotifications}
            className="flex items-center gap-1 font-semibold text-rose-600 hover:underline"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear all
          </button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto space-y-2.5">
          {notifications.length === 0 ? (
            <div className="text-center py-10 text-gray-400 text-xs">
              <Bell className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p>No notifications at the moment</p>
            </div>
          ) : (
            notifications.map(item => (
              <div
                key={item.id}
                className={`p-3 rounded-2xl border transition-colors flex items-start justify-between gap-2.5 ${
                  item.isRead ? 'bg-gray-50 border-gray-200' : 'bg-blue-50/60 border-blue-200'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-900">{item.title}</span>
                    <span className="text-[10px] text-gray-400">{item.timestamp}</span>
                  </div>
                  <p className="text-xs text-gray-600 leading-relaxed">{item.message}</p>
                </div>
                <button
                  onClick={() => deleteNotification(item.id)}
                  className="text-gray-400 hover:text-rose-600 p-1 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
