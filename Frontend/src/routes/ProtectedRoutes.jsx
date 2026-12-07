import { Navigate,Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ProtectedRoute = ({allowedRoles}) =>{
    const {user, loading} = useAuth()

    // checking the authentication
    if(loading){
        return(
            <div className="flex min-h-screen items-center justify-center">
                <p className="text-lg font-medium text-gray-600">checking authentication please wait...</p>
            </div>
        );
    }


    //redirecting the unauthenticated user
    if(!user){
        const loginPath = allowedRoles?.includes("admin") ? '/admin/login' : '/login';
        return <Navigate to={loginPath} replace />
    }

    // check user role
    if(allowedRoles &&  !allowedRoles.includes(user.role)){
        return <Navigate to={user.role === 'admin' ? '/admin/home' : '/feed'} replace />
    }

    return <Outlet/>;
}

export default ProtectedRoute;