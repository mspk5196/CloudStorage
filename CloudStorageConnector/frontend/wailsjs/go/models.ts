export namespace service {
	
	export class TrayService {
	
	
	    static createFrom(source: any = {}) {
	        return new TrayService(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	
	    }
	}

}

