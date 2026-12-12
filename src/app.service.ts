import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
	public getHello(): string {
		return 'Hello World! Date: 12/12/2026 18:56';
	}

	public getHealth(): string {
		return 'OK';
	}
}
