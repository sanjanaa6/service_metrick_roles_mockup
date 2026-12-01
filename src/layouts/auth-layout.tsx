import { Outlet } from "react-router-dom";

const AuthLayout: React.FC = () => {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      
      {/* Left Side Image */}
      <div className="hidden lg:flex flex-col justify-between bg-muted p-6">
        <img
          src="https://images.unsplash.com/photo-1581862142388-23e1c52ca091?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w0NTYyMDF8MHwxfHNlYXJjaHwxfHx0b3lvdGF8ZW58MHx8fHwxNzM5NTE1NzEyfDA&ixlib=rb-4.0.3&q=80&w=1080"
          alt="Auth background"
          className="w-full h-full object-cover rounded-xl"
        />
      </div>

      {/* Right Side Form */}
      <div className="flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </div>

    </div>
  );
};

export default AuthLayout;
