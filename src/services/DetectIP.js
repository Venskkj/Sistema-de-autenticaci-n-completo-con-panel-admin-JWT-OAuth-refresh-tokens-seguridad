// src/services/DetectIP.js
const os = require('os');
const { networkInterfaces } = require('os');

class DetectIP {
    constructor() {
        this.ipAddress = null;
        this.country = null;
        this.city = null;
        this.isp = null;
        this.userAgent = null;
        this.device = null;
    }

    // Obtener IP real del cliente
    getClientIP(req) {
        // Priorizar IP real (proxy, load balancer, etc.)
        const ip = req.headers['x-forwarded-for']?.split(',')[0] ||
                   req.headers['x-real-ip'] ||
                   req.connection?.remoteAddress ||
                   req.socket?.remoteAddress ||
                   req.ip ||
                   '0.0.0.0';

        // Limpiar IPv6 localhost
        return ip.replace(/^::ffff:/, '');
    }

    // Obtener información del dispositivo
    getDeviceInfo(req) {
        const userAgent = req.headers['user-agent'] || 'Desconocido';
        
        // Detectar navegador
        const browser = this.detectBrowser(userAgent);
        
        // Detectar sistema operativo
        const os = this.detectOS(userAgent);
        
        // Detectar dispositivo
        const device = this.detectDevice(userAgent);

        return {
            browser,
            os,
            device,
            userAgent
        };
    }

    // Detectar navegador
    detectBrowser(userAgent) {
        if (userAgent.includes('Chrome')) return 'Chrome';
        if (userAgent.includes('Firefox')) return 'Firefox';
        if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) return 'Safari';
        if (userAgent.includes('Edge')) return 'Edge';
        if (userAgent.includes('Opera')) return 'Opera';
        return 'Navegador desconocido';
    }

    // Detectar sistema operativo
    detectOS(userAgent) {
        if (userAgent.includes('Windows')) return 'Windows';
        if (userAgent.includes('Mac OS')) return 'macOS';
        if (userAgent.includes('Linux')) return 'Linux';
        if (userAgent.includes('Android')) return 'Android';
        if (userAgent.includes('iOS')) return 'iOS';
        return 'SO desconocido';
    }

    // Detectar tipo de dispositivo
    detectDevice(userAgent) {
        if (userAgent.includes('Mobile') || userAgent.includes('Android') || userAgent.includes('iPhone')) {
            return 'Móvil';
        }
        if (userAgent.includes('Tablet') || userAgent.includes('iPad')) {
            return 'Tablet';
        }
        return 'Escritorio';
    }

    // Obtener información de IP mediante API externa (opcional)
    async getIPInfo(ip) {
        try {
            // Usar ip-api.com (gratuito, sin API key)
            const response = await fetch(`http://ip-api.com/json/${ip}?fields=status,country,city,isp,timezone`);
            const data = await response.json();
            
            if (data.status === 'success') {
                return {
                    country: data.country || 'Desconocido',
                    city: data.city || 'Desconocida',
                    isp: data.isp || 'Desconocido',
                    timezone: data.timezone || 'Desconocida'
                };
            }
            return null;
        } catch (error) {
            console.error('Error obteniendo información de IP:', error.message);
            return null;
        }
    }

    // Método principal para obtener toda la información
    async getFullInfo(req) {
        const ip = this.getClientIP(req);
        const deviceInfo = this.getDeviceInfo(req);
        
        let ipInfo = null;
        if (ip !== '127.0.0.1' && ip !== '0.0.0.0' && ip !== '::1') {
            ipInfo = await this.getIPInfo(ip);
        }

        return {
            ip: ip,
            country: ipInfo?.country || 'Local',
            city: ipInfo?.city || 'Local',
            isp: ipInfo?.isp || 'Local',
            timezone: ipInfo?.timezone || 'Local',
            browser: deviceInfo.browser,
            os: deviceInfo.os,
            deviceType: deviceInfo.device,
            userAgent: deviceInfo.userAgent,
            fullInfo: ipInfo
        };
    }

    // Obtener IP local del servidor
    getServerIP() {
        const interfaces = networkInterfaces();
        for (const name of Object.keys(interfaces)) {
            for (const iface of interfaces[name]) {
                if (iface.family === 'IPv4' && !iface.internal) {
                    return iface.address;
                }
            }
        }
        return '127.0.0.1';
    }
}

module.exports = new DetectIP();